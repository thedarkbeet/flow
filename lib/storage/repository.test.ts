import { IDBFactory } from "fake-indexeddb";
import { openDB } from "idb";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteCommand } from "@/lib/notes/notes";
import type { TaskCommand } from "@/lib/tasks/tasks";
import type { TimerCommand, TimerState } from "@/lib/timer/timer";
import type { SettingsPatch } from "@/lib/workspaces/settings";
import type { WorkspaceSettings } from "@/lib/workspaces/workspaces";

import { EXAMPLE_LINK } from "@/lib/music/music";
import { DEFAULT_DURATIONS } from "@/lib/timer/durations";
import { createIdleTimer, remainingMs, transition } from "@/lib/timer/timer";
import { DEFAULT_SETTINGS, openWorkspace } from "@/lib/workspaces/settings";
import { HOME } from "@/lib/workspaces/workspaces";

import type { Change } from "./flow-data";
import type { DatabaseName, Unsaved } from "./repository";

import { createRepository } from "./repository";
import { SETTINGS_VERSION, TIMER_VERSION, UnreadableDataError } from "./schema";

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

/** Settings as the version before workspaces wrote them. */
const fourth = {
  schemaVersion: 4,
  durations: { ...DEFAULT_DURATIONS, focus: 50 * MINUTE },
  intention: "Read",
  taskId: null,
  notify: true,
  scene: "evening-lake",
  weather: { kind: "snow", intensity: 80 },
  sounds: {
    volume: 30,
    levels: { rain: 40, wind: 15 },
    mixes: [
      {
        name: "Дождь",
        levels: { rain: 40, wind: 15 },
      },
    ],
    mix: "Дождь",
  },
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
    saveSettings: (settings: SettingsPatch) => repository.apply({ settings }, START),
  };
}

function home(settings: Partial<WorkspaceSettings>): SettingsPatch {
  return {
    workspaces: { default: settings },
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
      focusCounts: { default: 1 },
    });
    expect(second).toEqual(first);
    expect(await completions()).toEqual(["a"]);
  });

  it("keeps settings", async () => {
    await tabA.saveSettings(home({ intention: "Подготовить заметки" }));
    await tabB.saveSettings({ notify: true });

    expect((await openTab().load(nothing, START)).settings)
      .toEqual({
        ...DEFAULT_SETTINGS,
        notify: true,
        workspaces: [
          { ...HOME, intention: "Подготовить заметки" },
        ],
      });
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
      expect(timer).toMatchObject({
        status: "completed",
        focusCounts: { default: 1 },
      });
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
  await tabB.saveSettings(home({
    durations: { ...DEFAULT_DURATIONS, focus: 50 * MINUTE },
  }));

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
      { schemaVersion: TIMER_VERSION + 1, anything: true },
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
      "settings without workspaces",
      "settings",
      { ...DEFAULT_SETTINGS, schemaVersion: SETTINGS_VERSION, workspaces: [] },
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
        ...fourth,
        weather: { kind: "fog", intensity: 35 },
      },
    ],
    [
      "damaged sounds",
      "settings",
      {
        ...fourth,
        sounds: { ...fourth.sounds, volume: 500 },
      },
    ],
    [
      "damaged settings of the second version",
      "settings",
      {
        ...fourth,
        schemaVersion: 2,
        weather: null,
      },
    ],
    [
      "a missing open workspace",
      "settings",
      { ...DEFAULT_SETTINGS, schemaVersion: SETTINGS_VERSION, workspaceId: "gone" },
    ],
    [
      "a damaged workspace",
      "settings",
      {
        ...DEFAULT_SETTINGS,
        schemaVersion: SETTINGS_VERSION,
        workspaces: [
          { ...HOME, panels: null },
        ],
      },
    ],
    [
      "sounds that are missing",
      "settings",
      { ...fourth, sounds: null },
    ],
    [
      "settings without a scene",
      "settings",
      { ...fourth, scene: undefined },
    ],
  ];

  it.each(damaged)("rejects %s and leaves it untouched", async (_, store, value) => {
    await tabA.load(nothing, START);
    await writeRaw(store, value);

    await expect(tabA.load({
      ...nothing,
      timer: createIdleTimer({ default: 3 }),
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
    const value = { schemaVersion: TIMER_VERSION + 1, anything: true };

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
    expect((await tabA.load(nothing, START)).settings).toEqual({
      ...DEFAULT_SETTINGS,
      notify: true,
      workspaces: [
        { ...HOME, durations: first.durations },
      ],
    });
    expect(await readRaw("settings")).toEqual(first);
  });

  it("are written in the current version by the next change", async () => {
    await tabA.saveSettings(home({ scene: "evening-lake" }));

    expect(await readRaw("settings")).toEqual({
      ...DEFAULT_SETTINGS,
      schemaVersion: SETTINGS_VERSION,
      notify: true,
      workspaces: [
        { ...HOME, durations: first.durations, scene: "evening-lake" },
      ],
    });
    expect(openWorkspace((await openTab().load(nothing, START)).settings).scene).toBe("evening-lake");
  });
});

it("settings from the second version keep everything and gain the sounds", async () => {
  const { sounds, taskId, ...others } = fourth;
  const second = { ...others, schemaVersion: 2, intention: "" };

  await tabA.load(nothing, START);
  await writeRaw("settings", second);

  const { durations, notify, scene, weather } = second;
  const migrated = {
    ...DEFAULT_SETTINGS,
    notify,
    workspaces: [
      { ...HOME, durations, scene, weather },
    ],
  };

  expect((await tabA.load(nothing, START)).settings).toEqual(migrated);
  expect(await readRaw("settings")).toEqual(second);

  await tabA.saveSettings({ notify: false });

  expect(await readRaw("settings")).toEqual({ ...migrated, schemaVersion: SETTINGS_VERSION, notify: false });
});

it("settings from the fifth version keep every workspace and gain music", async () => {
  const { music, workspaces: [home], ...others } = DEFAULT_SETTINGS;
  const { musicId, panels, ...rest } = { ...home!, scene: "evening-lake" };
  const old = {
    ...rest,
    panels: { tool: "notes", timerHidden: true, timerCollapsed: false },
  };
  const fifth = {
    ...others,
    schemaVersion: 5,
    workspaceId: "s",
    workspaces: [
      old,
      { ...old, id: "s", name: "Study" },
    ],
  };

  await tabA.load(nothing, START);
  await writeRaw("settings", fifth);

  expect((await tabA.load(nothing, START)).settings).toEqual({
    ...others,
    music,
    workspaceId: "s",
    workspaces: [
      {
        ...rest,
        musicId,
        panels: {
          ...panels,
          open: ["notes"],
        },
      },
      {
        ...rest,
        musicId,
        panels: {
          ...panels,
          open: ["notes"],
        },
        id: "s",
        name: "Study",
      },
    ],
  });
  expect(await readRaw("settings")).toEqual(fifth);
});

it("settings from the sixth version keep music and the open tool", async () => {
  const music = {
    volume: 40,
    links: [
      { ...EXAMPLE_LINK, id: "a" },
    ],
  };
  const sixth = {
    ...DEFAULT_SETTINGS,
    schemaVersion: 6,
    music,
    workspaces: [
      {
        ...HOME,
        musicId: "a",
        panels: { tool: "sounds", timerHidden: false, timerCollapsed: true },
      },
    ],
  };
  const migrated = {
    ...DEFAULT_SETTINGS,
    music,
    workspaces: [
      {
        ...HOME,
        musicId: "a",
        panels: {
          open: ["timer", "sounds"],
          places: {},
          timerCollapsed: true,
        },
      },
    ],
  };

  await tabA.load(nothing, START);
  await writeRaw("settings", sixth);

  expect((await tabA.load(nothing, START)).settings).toEqual(migrated);
  expect(await readRaw("settings")).toEqual(sixth);

  await tabA.saveSettings({ notify: true });

  expect(await readRaw("settings")).toEqual({ ...migrated, schemaVersion: SETTINGS_VERSION, notify: true });
});

it("everything from before workspaces belongs to Home", async () => {
  await tabA.apply({
    task: {
      type: "add",
      id: "t",
      workspaceId: "default",
      title: "Read",
      column: "backlog",
    },
  }, START);
  await writeRaw("settings", fourth);
  await writeRaw("timer", {
    schemaVersion: 1,
    revision: 7,
    state: { status: "idle", completedFocusCount: 3 },
  });

  const { settings, timer, tasks } = await tabA.load(nothing, START);
  const { durations, intention, taskId, scene, weather, sounds } = fourth;

  expect(settings).toEqual({
    workspaceId: "default",
    notify: true,
    volume: sounds.volume,
    mixes: sounds.mixes,
    music: DEFAULT_SETTINGS.music,
    workspaces: [
      {
        ...HOME,
        durations,
        intention,
        taskId,
        scene,
        weather,
        levels: sounds.levels,
        mix: sounds.mix,
      },
    ],
  });
  expect(timer).toEqual(createIdleTimer({ default: 3 }));
  expect(tasks).toMatchObject([
    { id: "t", workspaceId: "default" },
  ]);
  // Reading alone rewrites nothing.
  expect(await readRaw("settings")).toEqual(fourth);
});

describe("workspaces", () => {
  const create = (id: string, name: string, settings: Partial<WorkspaceSettings> = {}): Change => ({
    workspace: { type: "create", id, name, settings },
  });
  const drop = (id: string): Change => ({
    timer: { type: "reconcile" },
    workspace: { type: "delete", id },
  });
  const add = (id: string, workspaceId: string): Change => ({
    task: {
      type: "add",
      id,
      workspaceId,
      title: id,
      column: "backlog",
    },
  });
  const names = ({ settings }: Awaited<ReturnType<Tab["load"]>>) => settings.workspaces.map(({ name }) => name);

  it("are created and opened in one change, and survive a reload", async () => {
    await tabA.apply({
      ...create("s", " Study ", { scene: "evening-lake" }),
      settings: { workspaceId: "s" },
    }, START);

    const { settings } = await openTab().load(nothing, START);

    expect(openWorkspace(settings)).toEqual({
      ...HOME,
      id: "s",
      name: "Study",
      scene: "evening-lake",
    });
    expect(settings.workspaces).toHaveLength(2);
  });

  it("have different names, also when two tabs create them at once", async () => {
    await Promise.all([
      tabA.apply({
        ...create("a", "Study"),
        settings: { workspaceId: "a" },
      }, START),
      tabB.apply({
        ...create("b", "STUDY"),
        settings: { workspaceId: "b" },
      }, START),
    ]);
    await tabA.apply(create("c", "Coding"), START);

    const renamed = await tabA.apply({
      workspace: { type: "rename", id: "c", name: "study" },
    }, START);

    expect(names(renamed)).toEqual(["Home", "Study", "Coding"]);
    expect(renamed.settings.workspaceId).toBe("a");
  });

  it("t07: opening another one leaves the running session, its task and its owner alone", async () => {
    await tabA.apply(create("s", "Study"), START);
    await tabA.applyCommand({
      ...startFocus("a"),
      taskId: "t",
    } as TimerCommand, START);

    const before = (await tabA.load(nothing, START)).timer;
    const opened = await tabB.apply({
      settings: { workspaceId: "s" },
    }, START + MINUTE);

    expect(opened.timer).toEqual(before);
    await tabA.load(nothing, START + 25 * MINUTE);
    expect(await records("completions")).toMatchObject([
      { intervalId: "a", workspaceId: "default", taskId: "t" },
    ]);
    expect((await tabA.load(nothing, START + 26 * MINUTE)).timer.focusCounts).toEqual({ default: 1 });
  });

  it("take their tasks, notes and count when deleted, and leave the sessions", async () => {
    await tabA.apply({
      ...create("s", "Study"),
      settings: { workspaceId: "s" },
    }, START);
    await tabA.apply(add("mine", "default"), START);
    await tabA.apply(add("theirs", "s"), START);
    await tabA.apply({
      note: {
        type: "save",
        id: "n",
        workspaceId: "s",
        text: "Lab",
        base: "",
        copyId: "c",
      },
    }, START);
    await tabA.applyCommand({
      ...startFocus("a"),
      workspaceId: "s",
    } as TimerCommand, START);

    expect(names(await tabA.apply(drop("s"), START + MINUTE))).toEqual(["Home", "Study"]);

    // The time ran out unseen, so the session is credited first.
    const { settings, timer, tasks, notes } = await tabA.apply(drop("s"), START + 25 * MINUTE);

    expect(settings.workspaceId).toBe("default");
    expect(timer).toEqual(createIdleTimer());
    expect(tasks.map(({ id }) => id)).toEqual(["mine"]);
    expect(notes).toEqual([]);
    expect(await records("tasks")).toHaveLength(1);
    expect(await records("notes")).toEqual([]);
    expect(await completions()).toEqual(["a"]);
  });

  it("keep the last one", async () => {
    expect(names(await tabA.apply(drop("default"), START))).toEqual(["Home"]);
  });

  it("receive nothing after they are deleted", async () => {
    await tabA.apply(create("s", "Study"), START);
    await tabA.apply(drop("s"), START);
    await tabB.apply({
      ...add("late", "s"),
      note: {
        type: "save",
        id: "n",
        workspaceId: "s",
        text: "Late",
        base: "",
        copyId: "c",
      },
      settings: {
        workspaceId: "s",
        workspaces: {
          s: { scene: "evening-lake" },
        },
      },
    }, START);

    const { timer, tasks, notes, settings } = await tabB.applyCommand({
      ...startFocus("a"),
      workspaceId: "s",
    } as TimerCommand, START);

    expect(timer.status).toBe("idle");
    expect(tasks).toEqual([]);
    expect(notes).toEqual([]);
    expect(settings).toEqual(DEFAULT_SETTINGS);
  });

  it("order the tasks of each one separately", async () => {
    await tabA.apply(create("s", "Study"), START);

    for (const [id, workspaceId] of [
      ["a", "default"],
      ["b", "s"],
      ["c", "default"],
    ] as const) {
      await tabA.apply(add(id, workspaceId), START);
    }

    const { tasks } = await tabA.apply({
      task: {
        type: "move",
        id: "c",
        column: "backlog",
        beforeId: null,
      },
    }, START);

    expect(tasks.find(({ id }) => id === "b")).toMatchObject({ order: 0 });
    expect(tasks.filter(({ workspaceId }) => workspaceId === "default").sort((a, b) => a.order - b.order).map(({ id }) => id))
      .toEqual(["a", "c"]);
  });

  it("that were not saved are added later, once", async () => {
    await tabA.apply(create("old", "Old"), START);

    const unsaved: Unsaved = {
      ...nothing,
      changes: [
        create("s", "Study"),
        add("t", "s"),
        {
          workspace: { type: "delete", id: "old" },
        } as const,
      ].map(change => ({ change, at: START })),
      settings: {
        workspaceId: "s",
        workspaces: {
          s: { scene: "evening-lake" },
        },
      },
      knewSaved: true,
    };

    await tabA.load(unsaved, START);

    const result = await tabA.load(unsaved, START);

    expect(names(result)).toEqual(["Home", "Study"]);
    expect(openWorkspace(result.settings)).toMatchObject({ id: "s", scene: "evening-lake" });
    expect(result.tasks).toMatchObject([
      { id: "t", workspaceId: "s" },
    ]);
  });
});

describe("the intention from before tasks existed", () => {
  const { taskId: _, ...others } = fourth;
  const third = { ...others, schemaVersion: 3, intention: " Подготовить  заметки " };

  /** Until workspaces there was one count. */
  function toOldTimer({ focusCounts, ...state }: TimerState) {
    return { ...state, completedFocusCount: focusCounts.default };
  }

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
      await database.put("timer", {
        schemaVersion: 1,
        revision: 4,
        state: toOldTimer(timer),
      }, "current");
    }

    database.close();
  }

  const running = transition(createIdleTimer({ default: 1 }), startFocus("a"), START).state;

  it("becomes one task in progress that stays in the timer", async () => {
    await openOld();

    const [a, b] = await Promise.all([
      tabA.load(nothing, START),
      tabB.load(nothing, START),
    ]);

    expect(a.tasks).toMatchObject([
      { title: "Подготовить заметки", column: "progress", archivedAt: null },
    ]);
    expect(openWorkspace(a.settings)).toMatchObject({ intention: "", taskId: a.tasks[0]?.id });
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
      focusCounts: { default: 1 },
    });
  });

  it("takes over a session that ended while Flow was closed, and counts it once", async () => {
    await openOld(running);

    const { timer, tasks } = await tabA.load(nothing, START + 60 * MINUTE);

    expect(timer).toMatchObject({
      status: "completed",
      focusCounts: { default: 2 },
    });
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

    expect(timer.focusCounts).toEqual({ default: 2 });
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
      settings: home({ taskId: `task ${id}` }),
    });

    await Promise.all([
      tabA.apply(start("a"), START),
      tabB.apply(start("b"), START),
    ]);

    const { tasks, settings, timer } = await tabA.load(nothing, START);

    // The start that came second adds no task either.
    expect(tasks.map(task => task.id)).toEqual(["task a"]);
    expect(openWorkspace(settings).taskId).toBe("task a");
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

    expect(timer).toMatchObject({
      status: "completed",
      focusCounts: { default: 1 },
    });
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
  const { sounds: { volume, levels, mixes, mix } } = fourth;

  await tabA.saveSettings({
    volume,
    mixes,
    ...home({ levels, mix }),
  });

  const { settings } = await openTab().load(nothing, START);

  expect(settings).toMatchObject({ volume, mixes });
  expect(openWorkspace(settings)).toMatchObject({ levels, mix });
});

it("keeps the ID of a scene that has left the catalog", async () => {
  await tabA.saveSettings(home({ scene: "removed" }));

  expect(openWorkspace((await openTab().load(nothing, START)).settings).scene).toBe("removed");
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
      timer: createIdleTimer({ default: 1 }),
      credits: [credit],
      settings: home({ intention: "Read" }),
      changes: [],
      knewSaved: true,
    };

    await tabA.load(unsaved, START + 30 * MINUTE);

    const result = await tabA.load(unsaved, START + 30 * MINUTE);

    expect(result.timer).toEqual(createIdleTimer({ default: 1 }));
    expect(openWorkspace(result.settings).intention).toBe("Read");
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
      focusCounts: { default: 1 },
    });
    expect(await completions()).toEqual(["old"]);
  });
});
