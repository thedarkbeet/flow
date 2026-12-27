import { IDBFactory } from "fake-indexeddb";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Change } from "./flow-data";

import { countBackup, NewerBackupError, parseBackup, serializeBackup } from "./backup";
import { createRepository } from "./repository";
import { UnreadableDataError } from "./schema";

import "fake-indexeddb/auto";

const MINUTE = 60_000;
const START = Date.UTC(2026, 11, 24, 10);

const nothing = {
  timer: null,
  credits: [],
  settings: {},
  changes: [],
  knewSaved: false,
};

const history: Change[] = [
  {
    timer: {
      type: "start-focus",
      id: "s",
      durationMs: MINUTE,
      workspaceId: "default",
      taskId: "t",
    },
    task: {
      type: "add",
      id: "t",
      workspaceId: "default",
      title: "Подготовить заметки",
      column: "progress",
    },
    settings: {
      workspaces: {
        default: { taskId: "t", scene: "evening-lake" },
      },
    },
  },
  {
    task: {
      type: "add",
      id: "u",
      workspaceId: "default",
      title: "Read",
      column: "backlog",
    },
  },
  {
    note: {
      type: "save",
      id: "n",
      workspaceId: "default",
      text: "Lab\n<b>text</b>",
      base: "",
      copyId: "c",
    },
  },
  {
    timer: { type: "reconcile" },
    task: {
      type: "archive",
      ids: ["t"],
    },
  },
];

let names: Record<string, string>;
let clock: number;

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  // Names of new databases come from the clock.
  vi.spyOn(Date, "now").mockImplementation(() => clock++);
  names = {};
  clock = START;
});

/** A profile is a browser of its own, with its own first database. */
function openProfile(profile: string, write = (name: string) => {
  names[profile] = name;
}) {
  names[profile] ??= profile;

  return createRepository({
    read: () => names[profile]!,
    write,
  });
}

async function openUsed() {
  const repository = openProfile("a");

  for (const [index, change] of history.entries()) {
    await repository.apply(change, START + index * MINUTE);
  }

  return repository;
}

describe("a backup", () => {
  it("restores tasks, order, notes, sessions and settings in a fresh profile", async () => {
    const used = await openUsed();
    const backup = parseBackup(serializeBackup(await used.collect(START)));

    expect(countBackup(backup)).toEqual({ tasks: 2, notes: 1, sessions: 1 });

    const fresh = openProfile("b");

    await fresh.load(nothing, START);
    await fresh.restore(backup);

    const { timer, ...restored } = await fresh.load(nothing, START);
    const { timer: _, revision, ...original } = await used.load(nothing, START);

    expect(restored).toEqual({ ...original, revision: 1 });
    expect(timer).toEqual({
      status: "idle",
      focusCounts: { default: 1 },
    });
    expect((await fresh.collect(START)).completions).toEqual([
      {
        intervalId: "s",
        workspaceId: "default",
        taskId: "t",
        durationMs: MINUTE,
        completedAt: START + MINUTE,
      },
    ]);
  });

  it("t09: replaces everything, sets the old data aside and can be restored again", async () => {
    const used = await openUsed();
    const backup = await used.collect(START);
    const old = names.a!;

    await used.apply({
      task: { type: "rename", id: "u", title: "Changed" },
    }, START);
    await used.restore(backup);
    await used.restore(backup);

    expect(await used.collect(START)).toEqual(backup);

    names.a = old;
    expect((await openProfile("a").collect(START)).tasks.map(task => task.title)).toContain("Changed");
  });

  it("t09: that cannot be saved changes nothing", async () => {
    const backup = await (await openUsed()).collect(START);
    const other = openProfile("b", () => {
      throw new Error("Blocked");
    });

    await other.apply({
      task: {
        type: "add",
        id: "mine",
        workspaceId: "default",
        title: "Mine",
        column: "backlog",
      },
    }, START);
    await expect(other.restore(backup)).rejects.toThrow("Blocked");

    expect((await other.collect(START)).tasks.map(task => task.id)).toEqual(["mine"]);
    await vi.waitFor(async () => {
      expect((await indexedDB.databases()).map(({ name }) => name).toSorted()).toEqual(["a", "b"]);
    });
  });
});

it("a backup from before workspaces is restored into Home", async () => {
  const file = JSON.parse(serializeBackup(await (await openUsed()).collect(START)));
  const { focusCounts, settings: { workspaces: [home], volume, mixes, notify }, ...others } = file;
  const { durations, intention, taskId, scene, weather, levels, mix } = home;
  const backup = parseBackup(JSON.stringify({
    ...others,
    version: 1,
    completedFocusCount: focusCounts.default,
    settings: {
      schemaVersion: 4,
      durations,
      intention,
      taskId,
      notify,
      scene,
      weather,
      sounds: { volume, levels, mixes, mix },
    },
  }));

  expect(backup).toEqual(parseBackup(JSON.stringify(file)));
  expect(backup.settings.workspaces).toMatchObject([
    { name: "Home", scene: "evening-lake", taskId: "t" },
  ]);
});

const OLD_PANELS = { tool: null, timerHidden: false, timerCollapsed: false };

it("a backup from before music is restored without links", async () => {
  const file = JSON.parse(serializeBackup(await (await openUsed()).collect(START)));
  const { settings: { music, workspaces, ...settings }, ...others } = file;
  const backup = parseBackup(JSON.stringify({
    ...others,
    settings: {
      ...settings,
      schemaVersion: 5,
      workspaces: workspaces.map(({ musicId, panels, ...workspace }: Record<string, unknown>) => ({ ...workspace, panels: OLD_PANELS })),
    },
  }));

  expect(music.links).toEqual([]);
  expect(backup).toEqual(parseBackup(JSON.stringify(file)));
});

it("a backup from before moving windows is restored with its open tool", async () => {
  const file = JSON.parse(serializeBackup(await (await openUsed()).collect(START)));
  const { settings: { workspaces, ...settings }, ...others } = file;
  const backup = parseBackup(JSON.stringify({
    ...others,
    settings: {
      ...settings,
      schemaVersion: 6,
      workspaces: workspaces.map((workspace: object) => ({
        ...workspace,
        panels: { ...OLD_PANELS, tool: "notes" },
      })),
    },
  }));

  expect(backup.settings.workspaces.map(({ panels }) => panels.open)).toEqual(workspaces.map(() => ["timer", "notes"]));
});

it("keeps the places of windows", async () => {
  const file = JSON.parse(serializeBackup(await (await openUsed()).collect(START)));
  const panels = {
    open: ["notes", "timer"],
    places: {
      notes: {
        x: 12,
        y: 40,
        fromRight: true,
        fromBottom: false,
        chosen: true,
      },
    },
    timerCollapsed: false,
  };

  file.settings.workspaces[0].panels = panels;

  const backup = parseBackup(JSON.stringify(file));

  expect(JSON.parse(serializeBackup(backup)).settings.workspaces[0].panels).toEqual(panels);
});

describe("t09: a file", () => {
  async function changed(change: (file: any) => void) {
    const file = JSON.parse(serializeBackup(await (await openUsed()).collect(START)));

    change(file);

    return JSON.stringify(file);
  }

  it.each<[string, (file: any) => void]>([
    [
      "from another application",
      file => file.app = "other",
    ],
    [
      "without notes",
      file => delete file.notes,
    ],
    [
      "with a damaged task",
      file => file.tasks[0].title = 5,
    ],
    [
      "with a damaged session",
      file => file.completions[0].durationMs = -1,
    ],
    [
      "with a repeated session",
      file => file.completions.push(file.completions[0]),
    ],
    [
      "with damaged settings",
      file => file.settings.workspaces = [],
    ],
    [
      "without a date",
      file => file.exportedAt = "today",
    ],
  ])("%s is refused", async (_, change) => {
    const text = await changed(change);

    expect(() => parseBackup(text)).toThrow(UnreadableDataError);
  });

  it.each(["", "{", "null", "[]", "\"flow\""])("with the text %j is refused", (text) => {
    expect(() => parseBackup(text)).toThrow(UnreadableDataError);
  });

  it.each<[string, (file: any) => void]>([
    [
      "backup",
      file => file.version = 3,
    ],
    [
      "settings",
      file => file.settings.schemaVersion += 1,
    ],
  ])("with newer %s is recognized", async (_, change) => {
    const text = await changed(change);

    expect(() => parseBackup(text)).toThrow(NewerBackupError);
  });
});
