import { IDBFactory } from "fake-indexeddb";
import { openDB } from "idb";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteCommand } from "@/lib/notes/notes";
import type { TaskCommand } from "@/lib/tasks/tasks";
import type { TimerCommand, TimerState } from "@/lib/timer/timer";

import { DEFAULT_DURATIONS } from "@/lib/timer/durations";
import { createIdleTimer, remainingMs, transition } from "@/lib/timer/timer";

import type { Change } from "./flow-data";
import type { DatabaseName, Unsaved } from "./repository";
import type { Settings } from "./schema";

import { createRepository } from "./repository";
import { DEFAULT_SETTINGS, SETTINGS_VERSION, UnreadableDataError } from "./schema";

import "fake-indexeddb/auto";

const MINUTE = 60_000;
const START = Date.UTC(2026, 11, 24, 10);

const nothing: Unsaved = {
  timer: null,
  credits: [],
  settings: {},
  changes: [],
  knewSaved: false,
};

let currentName: string | null;
let tabA: Tab;
let tabB: Tab;

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  currentName = null;
  tabA = openTab();
  tabB = openTab();
});

type Tab = ReturnType<typeof openTab>;

function openTab(database: DatabaseName = {
  read: () => currentName,
  write: (name) => {
    currentName = name;
  },
}) {
  const repository = createRepository(database);

  return {
    ...repository,
    applyCommand: (timer: TimerCommand, now: number) => repository.apply({ timer }, now),
    saveSettings: (settings: Partial<Settings>) => repository.apply({ settings }, START),
  };
}

function startFocus(id: string): TimerCommand {
  return {
    type: "start-focus",
    id,
    durationMs: 25 * MINUTE,
    workspaceId: "default",
  };
}

async function completions(name = "flow") {
  const database = await openDB(name);
  const keys = await database.getAllKeys("completions");

  database.close();

  return keys;
}

async function records(store: string) {
  const database = await openDB("flow");
  const values: unknown[] = await database.getAll(store);

  database.close();

  return values;
}

async function writeRaw(store: string, value: unknown) {
  const database = await openDB("flow");

  await database.put(store, value, "current");
  database.close();
}

async function readRaw(store: string) {
  const database = await openDB("flow");
  const value: unknown = await database.get(store, "current");

  database.close();

  return value;
}

describe("t03: reload", () => {
  it("restores a paused interval after an hour with its ID and remaining time", async () => {
    await tabA.applyCommand(startFocus("a"), START);
    await tabA.applyCommand({ type: "pause", intervalId: "a" }, START + 7 * MINUTE);
    tabA.close();

    const { timer } = await openTab().load(nothing, START + 67 * MINUTE);

    expect(timer).toMatchObject({
      status: "paused",
      interval: { id: "a" },
    });
    expect(remainingMs(timer, START + 67 * MINUTE)).toBe(18 * MINUTE);
  });

  it("restores a running interval with its deadline", async () => {
    await tabA.applyCommand(startFocus("a"), START);

    expect((await openTab().load(nothing, START + MINUTE)).timer)
      .toMatchObject({ status: "running", deadline: START + 25 * MINUTE });
  });

  it("credits a session that ended while Flow was closed, once and at its deadline", async () => {
    await tabA.applyCommand(startFocus("a"), START);

    const later = START + 24 * 60 * MINUTE;
    const first = await openTab().load(nothing, later);
    const second = await openTab().load(nothing, later);

    expect(first.timer).toMatchObject({
      status: "completed",
      completedAt: START + 25 * MINUTE,
      completedFocusCount: 1,
    });
    expect(second).toEqual(first);
    expect(await completions()).toEqual(["a"]);
  });

  it("keeps settings", async () => {
    await tabA.saveSettings({ intention: "Подготовить заметки" });
    await tabB.saveSettings({ notify: true });

    expect((await openTab().load(nothing, START)).settings)
      .toEqual({ ...DEFAULT_SETTINGS, intention: "Подготовить заметки", notify: true });
  });
});

describe("t06: two tabs", () => {
  it("records one completion and converges when expiry meets a stale pause", async () => {
    await tabA.applyCommand(startFocus("a"), START);

    const deadline = START + 25 * MINUTE;
    const results = await Promise.all([
      tabA.applyCommand({ type: "reconcile" }, deadline),
      tabB.applyCommand({ type: "pause", intervalId: "a" }, deadline + 5),
      tabB.applyCommand({ type: "reconcile" }, deadline + 5),
    ]);

    for (const { timer } of results) {
      expect(timer).toMatchObject({ status: "completed", completedFocusCount: 1 });
    }

    expect(await completions()).toEqual(["a"]);
  });

  it("starts only one of two concurrent sessions", async () => {
    const [a, b] = await Promise.all([
      tabA.applyCommand(startFocus("a"), START),
      tabB.applyCommand(startFocus("b"), START + 1),
    ]);

    expect(a).toEqual(b);
    expect(a.timer).toMatchObject({
      interval: { id: "a" },
    });
  });

  it("does not let a stale command touch a completed session", async () => {
    await tabA.applyCommand(startFocus("a"), START);
    await tabA.applyCommand({ type: "reconcile" }, START + 25 * MINUTE);

    for (const type of ["pause", "resume", "reset"] as const) {
      expect((await tabB.applyCommand({ type, intervalId: "a" }, START + 26 * MINUTE)).timer.status)
        .toBe("completed");
    }
  });
});

it("t07: a changed duration leaves the running deadline alone", async () => {
  await tabA.applyCommand(startFocus("a"), START);
  await tabB.saveSettings({
    durations: { ...DEFAULT_DURATIONS, focus: 50 * MINUTE },
  });

  expect((await tabA.load(nothing, START + MINUTE)).timer).toMatchObject({
    deadline: START + 25 * MINUTE,
    interval: { durationMs: 25 * MINUTE, workspaceId: "default" },
  });
});

describe("t08: unreadable data", () => {
  const damaged: [string, string, unknown][] = [
    [
      "a newer timer schema",
      "timer",
      { schemaVersion: 2, anything: true },
    ],
    [
      "a damaged timer",
      "timer",
      {
        schemaVersion: 1,
        revision: 1,
        state: { status: "running" },
      },
    ],
    [
      "a newer settings schema",
      "settings",
      { ...DEFAULT_SETTINGS, schemaVersion: SETTINGS_VERSION + 1 },
    ],
    [
      "damaged settings",
      "settings",
      { ...DEFAULT_SETTINGS, schemaVersion: SETTINGS_VERSION, intention: 5 },
    ],
    [
      "damaged settings of the first version",
      "settings",
      {
        durations: DEFAULT_DURATIONS,
        intention: 5,
        notify: false,
        schemaVersion: 1,
      },
    ],
    [
      "damaged weather",
      "settings",
      {
        ...DEFAULT_SETTINGS,
        schemaVersion: SETTINGS_VERSION,
        weather: { kind: "fog", intensity: 35 },
      },
    ],
    [
      "damaged sounds",
      "settings",
      {
        ...DEFAULT_SETTINGS,
        schemaVersion: SETTINGS_VERSION,
        sounds: { ...DEFAULT_SETTINGS.sounds, volume: 500 },
      },
    ],
    [
      "damaged settings of the second version",
      "settings",
      {
        ...DEFAULT_SETTINGS,
        schemaVersion: 2,
        weather: null,
      },
    ],
    [
      "settings without a scene",
      "settings",
      { ...DEFAULT_SETTINGS, schemaVersion: SETTINGS_VERSION, scene: undefined },
    ],
  ];

  it.each(damaged)("rejects %s and leaves it untouched", async (_, store, value) => {
    await tabA.load(nothing, START);
    await writeRaw(store, value);

    await expect(tabA.load({
      ...nothing,
      timer: createIdleTimer(3),
      settings: { notify: true },
    }, START))
      .rejects
      .toBeInstanceOf(UnreadableDataError);
    expect(await readRaw(store)).toEqual(value);
  });

  it("rejects a database from a newer version", async () => {
    (await openDB("flow", 3)).close();

    await expect(tabA.load(nothing, START)).rejects.toMatchObject({ name: "VersionError" });
  });

  it("starts fresh in a new database and keeps the old one", async () => {
    const value = { schemaVersion: 2, anything: true };

    await tabA.load(nothing, START);
    await writeRaw("timer", value);
    await tabA.startFresh();

    expect((await tabA.load(nothing, START)).timer).toEqual(createIdleTimer());
    expect((await openTab().applyCommand(startFocus("a"), START)).timer.status).toBe("running");
    expect(await readRaw("timer")).toEqual(value);
  });
});

describe("settings from the first version", () => {
  const first = {
    schemaVersion: 1,
    durations: { ...DEFAULT_DURATIONS, focus: 50 * MINUTE },
    intention: "",
    notify: true,
  };

  beforeEach(async () => {
    await tabA.load(nothing, START);
    await writeRaw("settings", first);
  });

  it("are read with the default scene, weather and sounds", async () => {
    const { schemaVersion, ...saved } = first;

    expect((await tabA.load(nothing, START)).settings).toEqual({
      ...DEFAULT_SETTINGS,
      ...saved,
    });
    expect(await readRaw("settings")).toEqual(first);
  });

  it("are written in the current version by the next change", async () => {
    await tabA.saveSettings({ scene: "evening-lake" });

    expect(await readRaw("settings")).toEqual({
      ...first,
      schemaVersion: SETTINGS_VERSION,
      scene: "evening-lake",
      weather: DEFAULT_SETTINGS.weather,
      sounds: DEFAULT_SETTINGS.sounds,
      taskId: null,
    });
    expect((await openTab().load(nothing, START)).settings.scene).toBe("evening-lake");
  });
});

it("settings from the second version keep everything and gain the sounds", async () => {
  const { sounds, ...others } = DEFAULT_SETTINGS;
  const second = {
    ...others,
    schemaVersion: 2,
    intention: "",
    scene: "evening-lake",
    weather: { kind: "snow", intensity: 80 },
  };

  await tabA.load(nothing, START);
  await writeRaw("settings", second);

  const { schemaVersion, ...saved } = second;

  expect((await tabA.load(nothing, START)).settings).toEqual({ ...saved, sounds });
  expect(await readRaw("settings")).toEqual(second);

  await tabA.saveSettings({ notify: true });

  expect(await readRaw("settings")).toEqual({
    ...second,
    schemaVersion: SETTINGS_VERSION,
    notify: true,
    sounds,
  });
});

describe("the intention from before tasks existed", () => {
  const { taskId: _, ...others } = DEFAULT_SETTINGS;
  const third = { ...others, schemaVersion: 3, intention: " Подготовить  заметки " };

  async function openOld(timer?: TimerState) {
    const database = await openDB("flow", 1, {
      upgrade(old) {
        old.createObjectStore("settings");
        old.createObjectStore("timer");
        old.createObjectStore("completions", { keyPath: "intervalId" });
      },
    });

    await database.put("settings", third, "current");

    if (timer) {
      await database.put("timer", { schemaVersion: 1, revision: 4, state: timer }, "current");
    }

    database.close();
  }

  const running = transition(createIdleTimer(1), startFocus("a"), START).state;

  it("becomes one task in progress that stays in the timer", async () => {
    await openOld();

    const [a, b] = await Promise.all([
      tabA.load(nothing, START),
      tabB.load(nothing, START),
    ]);

    expect(a.tasks).toMatchObject([
      { title: "Подготовить заметки", column: "progress", archivedAt: null },
    ]);
    expect(a.settings).toMatchObject({ intention: "", taskId: a.tasks[0]?.id });
    expect(b).toEqual(a);
    expect(await openTab().load(nothing, START)).toEqual(a);
  });

  it("takes over a running session without touching its time", async () => {
    await openOld(running);

    const { timer, tasks } = await tabA.load(nothing, START + MINUTE);

    expect(timer).toMatchObject({
      status: "running",
      deadline: START + 25 * MINUTE,
      interval: { id: "a", taskId: tasks[0]?.id },
      completedFocusCount: 1,
    });
  });

  it("takes over a session that ended while Flow was closed, and counts it once", async () => {
    await openOld(running);

    const { timer, tasks } = await tabA.load(nothing, START + 60 * MINUTE);

    expect(timer).toMatchObject({ status: "completed", completedFocusCount: 2 });
    expect(await records("completions")).toMatchObject([
      { intervalId: "a", taskId: tasks[0]?.id },
    ]);
  });

  it("takes over a session whose result is still on the screen", async () => {
    const { state, credit } = transition(running, { type: "reconcile" }, START + 25 * MINUTE);

    await openOld(state);

    const database = await openDB("flow");

    await database.put("completions", { ...credit, schemaVersion: 1 });
    database.close();

    const { timer, tasks } = await tabA.load(nothing, START + 60 * MINUTE);

    expect(timer.completedFocusCount).toBe(2);
    expect(await records("completions")).toMatchObject([
      { intervalId: "a", taskId: tasks[0]?.id },
    ]);
  });
});

describe("tasks and notes", () => {
  const add = (id: string, title = id): TaskCommand => ({
    type: "add",
    id,
    workspaceId: "default",
    title,
    column: "backlog",
  });
  const save = (text: string, base = ""): NoteCommand => ({
    type: "save",
    id: "n",
    workspaceId: "default",
    text,
    base,
    copyId: `copy of ${base}`,
  });

  it("start a session together with its new task", async () => {
    const start = (id: string): Change => ({
      timer: {
        ...startFocus(id),
        taskId: `task ${id}`,
      } as TimerCommand,
      task: add(`task ${id}`),
      settings: { taskId: `task ${id}` },
    });

    await Promise.all([
      tabA.apply(start("a"), START),
      tabB.apply(start("b"), START),
    ]);

    const { tasks, settings, timer } = await tabA.load(nothing, START);

    // The start that came second adds no task either.
    expect(tasks.map(task => task.id)).toEqual(["task a"]);
    expect(settings.taskId).toBe("task a");
    expect(timer).toMatchObject({
      interval: { taskId: "task a" },
    });
  });

  it("keep a session when its task is archived and deleted", async () => {
    await tabA.apply({
      task: add("t"),
    }, START);
    await tabA.applyCommand({
      ...startFocus("a"),
      taskId: "t",
    } as TimerCommand, START);
    await tabA.apply({
      task: {
        type: "archive",
        ids: ["t"],
      },
    }, START + MINUTE);
    await tabA.load(nothing, START + 25 * MINUTE);
    await tabA.apply({
      task: { type: "delete", id: "t" },
    }, START + 26 * MINUTE);

    expect(await records("tasks")).toEqual([]);
    expect(await records("completions")).toMatchObject([
      { intervalId: "a", taskId: "t" },
    ]);
  });

  it("add the task to a completed session that had none, without counting it again", async () => {
    await tabA.applyCommand(startFocus("a"), START);
    await tabA.load(nothing, START + 25 * MINUTE);

    const { timer } = await tabA.applyCommand({ type: "set-task", intervalId: "a", taskId: "t" }, START + 26 * MINUTE);

    expect(timer).toMatchObject({ status: "completed", completedFocusCount: 1 });
    expect(await records("completions")).toMatchObject([
      { intervalId: "a", taskId: "t", completedAt: START + 25 * MINUTE },
    ]);
  });

  it("from two tabs are all kept", async () => {
    await Promise.all([
      tabA.apply({
        task: add("a"),
      }, START),
      tabB.apply({
        task: add("b"),
      }, START),
      tabA.apply({
        note: save("Lab"),
      }, START),
    ]);
    await tabB.apply({
      note: save("Lab, from B", "Lab"),
    }, START + 1);
    await tabA.apply({
      note: save("Lab, from A", "Lab"),
    }, START + 2);

    const { tasks, notes } = await openTab().load(nothing, START);

    expect(tasks.map(task => task.id)).toEqual(["a", "b"]);
    expect(notes.map(note => note.text)).toEqual(["Lab, from B", "Lab, from A"]);
  });

  it("that were not saved are added later, once", async () => {
    await tabA.apply({
      task: add("a"),
    }, START);

    const unsaved: Unsaved = {
      ...nothing,
      changes: [
        {
          change: {
            task: { type: "rename", id: "a", title: "A" },
          },
          at: START + 1,
        },
        {
          change: {
            task: add("b"),
          },
          at: START + 2,
        },
        {
          change: {
            note: save("Lab"),
          },
          at: START + 3,
        },
      ],
      knewSaved: true,
    };

    await tabA.load(unsaved, START + 4);

    const { tasks, notes } = await tabA.load(unsaved, START + 4);

    expect(tasks.map(task => task.title).toSorted()).toEqual(["A", "b"]);
    expect(notes).toMatchObject([
      { text: "Lab", updatedAt: START + 3 },
    ]);
  });

  it.each([
    [
      "tasks",
      { id: "t", schemaVersion: 1, title: 5 },
    ],
    [
      "notes",
      { id: "n", schemaVersion: 2, text: "Newer" },
    ],
  ])("reject damaged %s and leave them untouched", async (store, value) => {
    await tabA.load(nothing, START);

    const database = await openDB("flow");

    await database.put(store, value);
    database.close();

    await expect(tabA.apply({
      task: add("a"),
    }, START)).rejects.toBeInstanceOf(UnreadableDataError);
    expect(await records(store)).toEqual([value]);
  });
});

it("keeps saved mixes", async () => {
  const sounds = {
    volume: 30,
    levels: { rain: 40, wind: 15 },
    mixes: [
      {
        name: "Дождь",
        levels: { rain: 40, wind: 15 },
      },
    ],
    mix: "Дождь",
  };

  await tabA.saveSettings({ sounds });

  expect((await openTab().load(nothing, START)).settings.sounds).toEqual(sounds);
});

it("keeps the ID of a scene that has left the catalog", async () => {
  await tabA.saveSettings({ scene: "removed" });

  expect((await openTab().load(nothing, START)).settings.scene).toBe("removed");
});

describe("saving again after a failure", () => {
  const credit = {
    intervalId: "a",
    workspaceId: "default",
    durationMs: 25 * MINUTE,
    completedAt: START + 25 * MINUTE,
  };

  it("adds a session that ended while nothing was saved, once", async () => {
    await tabA.applyCommand(startFocus("a"), START);

    const unsaved: Unsaved = {
      timer: createIdleTimer(1),
      credits: [credit],
      settings: { intention: "Read" },
      changes: [],
      knewSaved: true,
    };

    await tabA.load(unsaved, START + 30 * MINUTE);

    const result = await tabA.load(unsaved, START + 30 * MINUTE);

    expect(result.timer).toEqual(createIdleTimer(1));
    expect(result.settings.intention).toBe("Read");
    expect(await completions()).toEqual(["a"]);
  });

  it("does not credit a session that was reset meanwhile", async () => {
    await tabA.applyCommand(startFocus("a"), START);

    const result = await tabA.load(
      {
        ...nothing,
        timer: createIdleTimer(),
        knewSaved: true,
      },
      START + 60 * MINUTE,
    );

    expect(result.timer).toEqual(createIdleTimer());
    expect(await completions()).toEqual([]);
  });

  it("counts a saved session that ended unseen and keeps the current one", async () => {
    await tabA.applyCommand(startFocus("old"), START);

    const current = (await openTab({
      read: () => "other",
      write: () => {},
    })
      .applyCommand(startFocus("new"), START + 60 * MINUTE)).timer;
    const result = await tabA.load({ ...nothing, timer: current }, START + 61 * MINUTE);

    expect(result.timer).toMatchObject({
      status: "running",
      interval: { id: "new" },
      completedFocusCount: 1,
    });
    expect(await completions()).toEqual(["old"]);
  });
});
