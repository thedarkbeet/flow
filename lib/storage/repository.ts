import type { DBSchema, IDBPDatabase, IDBPTransaction } from "idb";

import { deleteDB, openDB } from "idb";

import type { FocusRecord, TimerState } from "@/lib/timer/timer";
import type { SettingsPatch } from "@/lib/workspaces/settings";

import { createId } from "@/lib/id";
import { addFocus, createIdleTimer, transition } from "@/lib/timer/timer";
import { applyPatch, DEFAULT_SETTINGS, findWorkspace, openWorkspace } from "@/lib/workspaces/settings";

import type { Backup } from "./backup";
import type { Change, FlowData, RecordChange } from "./flow-data";
import type { StoredCompletion, StoredNote, StoredSettings, StoredTask, StoredTimer } from "./schema";

import { applyChange, applyRecords } from "./flow-data";
import {
  hasOldIntention,
  parseCompletion,
  parseNote,
  parseSettings,
  parseTask,
  parseTimer,
  SCHEMA_VERSION,
  SETTINGS_VERSION,
  TIMER_VERSION,
} from "./schema";

/** Version 2 added tasks and notes. */
const DATABASE_VERSION = 2;
const DEFAULT_NAME = "flow";
const KEY = "current";
const STORES = [
  "settings",
  "timer",
  "completions",
  "tasks",
  "notes",
] as const;

type FlowDatabase = DBSchema & {
  settings: { key: string; value: StoredSettings };
  timer: { key: string; value: StoredTimer };
  completions: { key: string; value: StoredCompletion };
  tasks: { key: string; value: StoredTask };
  notes: { key: string; value: StoredNote };
};

type WriteTransaction = IDBPTransaction<FlowDatabase, typeof STORES, "readwrite">;

const EMPTY: SavedData = {
  timer: createIdleTimer(),
  revision: 0,
  settings: DEFAULT_SETTINGS,
  tasks: [],
  notes: [],
};

/** Remembers which database is in use after old data has been set aside. */
export type DatabaseName = {
  read: () => string | null;
  write: (name: string) => void;
};

/** What happened while nothing could be saved. */
export type Unsaved = {
  /** The latest timer, or null if it was not touched. */
  timer: TimerState | null;
  credits: FocusRecord[];
  settings: SettingsPatch;
  /** Changes to workspaces, tasks and notes with their time, repeated on the saved data later. */
  changes: { change: RecordChange; at: number }[];
  /** True if saved data had been read before saving stopped. */
  knewSaved: boolean;
};

export type SavedData = FlowData & {
  /** Grows with every change of the timer. */
  revision: number;
};

export type Repository = ReturnType<typeof createRepository>;

export function createRepository(name: DatabaseName) {
  let connection: Promise<IDBPDatabase<FlowDatabase>> | null = null;

  function close() {
    connection?.then(database => database.close(), () => {});
    connection = null;
  }

  function open(databaseName: string) {
    return openDB<FlowDatabase>(databaseName, DATABASE_VERSION, {
      upgrade(database, oldVersion) {
        if (oldVersion < 1) {
          database.createObjectStore("settings");
          database.createObjectStore("timer");
          database.createObjectStore("completions", { keyPath: "intervalId" });
        }

        database.createObjectStore("tasks", { keyPath: "id" });
        database.createObjectStore("notes", { keyPath: "id" });
      },
      // A newer Flow in another tab may upgrade. The next call reopens or fails visibly.
      blocking: close,
      terminated: () => {
        connection = null;
      },
    });
  }

  function connect() {
    if (!connection) {
      const opening = open(name.read() ?? DEFAULT_NAME);

      connection = opening;
      opening.catch(() => {
        if (connection === opening) {
          connection = null;
        }
      });
    }

    return connection;
  }

  /**
   * Applies a change to the saved data, not to the caller's copy, in one
   * transaction. Two tabs therefore take turns, and a completed session is
   * recorded once.
   */
  async function apply(change: Change, now: number): Promise<SavedData> {
    const tx = (await connect()).transaction(STORES, "readwrite");

    return guard(tx, async () => {
      const saved = await read(tx);
      const named = nameOldIntention(saved, now);
      const { data, credit } = applyChange(named.data, change, now);

      for (const record of [named.credit, credit]) {
        if (record) {
          await tx.objectStore("completions").put({ ...record, schemaVersion: SCHEMA_VERSION });
        }
      }

      return write(tx, saved, data);
    });
  }

  /** Reads everything, settles an expired interval and adds what was not saved yet. */
  async function load(unsaved: Unsaved, now: number): Promise<SavedData> {
    const tx = (await connect()).transaction(STORES, "readwrite");

    return guard(tx, async () => {
      const completions = tx.objectStore("completions");
      const saved = await read(tx);
      const { data: current, credit: named } = nameOldIntention(saved, now);

      // If the saved timer was known, the unsaved one already continues it.
      const settled = unsaved.knewSaved
        ? { state: current.timer, credit: null }
        : transition(current.timer, { type: "reconcile" }, now);

      const credits = new Map(
        [named, settled.credit, ...unsaved.credits]
          .filter(credit => credit !== null)
          .map(credit => [credit.intervalId, credit]),
      );

      let { focusCounts } = saved.timer;

      for (const [id, credit] of credits) {
        const isNew = await completions.getKey(id) === undefined;

        if (isNew) {
          focusCounts = addFocus(focusCounts, credit.workspaceId);
        }

        // A saved one can still gain its task.
        if (isNew || credit.taskId !== undefined) {
          await completions.put({ ...credit, schemaVersion: SCHEMA_VERSION });
        }
      }

      let data: FlowData = {
        ...current,
        timer: unsaved.timer ?? settled.state,
      };

      for (const { change, at } of unsaved.changes) {
        data = applyRecords(data, change, at);
      }

      const settings = Object.keys(unsaved.settings).length > 0
        ? applyPatch(data.settings, unsaved.settings)
        : data.settings;

      return write(tx, saved, {
        ...data,
        settings,
        timer: data.timer !== saved.timer || credits.size > 0
          ? {
              ...data.timer,
              // A deleted workspace takes its count with it.
              focusCounts: Object.fromEntries(Object.entries(focusCounts)
                .filter(([id]) => findWorkspace(settings, id))),
            }
          : saved.timer,
      });
    });
  }

  /**
   * Switches to a new database and leaves the old one as it is. If anything
   * fails, the old one stays in use.
   */
  async function startFresh(fill?: (database: IDBPDatabase<FlowDatabase>) => Promise<void>) {
    const freshName = `${DEFAULT_NAME}-${Date.now()}`;
    const fresh = await open(freshName);

    try {
      await fill?.(fresh);
      name.write(freshName);
    }
    catch (error) {
      fresh.close();
      void deleteDB(freshName).catch(() => {});

      throw error;
    }

    close();
    connection = Promise.resolve(fresh);
  }

  /** Everything that a backup holds. */
  async function collect(now: number): Promise<Backup> {
    const tx = (await connect()).transaction(STORES, "readwrite");

    return guard(tx, async () => {
      const { timer: { focusCounts }, settings, tasks, notes } = await read(tx);
      const completions = await tx.objectStore("completions").getAll();

      return {
        exportedAt: now,
        focusCounts,
        settings,
        tasks,
        notes,
        completions: completions.map(parseCompletion),
      };
    });
  }

  /** Replaces everything. The data so far stays in its own database. */
  function restore({ focusCounts, settings, tasks, notes, completions }: Backup): Promise<void> {
    return startFresh(async (database) => {
      const tx = database.transaction(STORES, "readwrite");

      await guard(tx, async () => {
        await write(tx, EMPTY, {
          timer: createIdleTimer(focusCounts),
          settings,
          tasks,
          notes,
        });
        await Promise.all(completions.map(record =>
          tx.objectStore("completions").put({ ...record, schemaVersion: SCHEMA_VERSION })));
      });
    });
  }

  return {
    apply,
    load,
    startFresh: () => startFresh(),
    collect,
    restore,
    close,
  };
}

type Transaction = { done: Promise<void>; abort: () => void };

/** Waits for the commit, and leaves nothing half-written if the work fails. */
async function guard<Result>(tx: Transaction, work: () => Promise<Result>): Promise<Result> {
  try {
    const result = await work();

    await tx.done;

    return result;
  }
  catch (error) {
    tx.done.catch(() => {});

    try {
      tx.abort();
    }
    catch {
      // It had already failed by itself.
    }

    throw error;
  }
}

type SavedWithOrigin = SavedData & {
  /** The intention was saved before tasks existed. */
  oldIntention: boolean;
};

async function read(tx: WriteTransaction): Promise<SavedWithOrigin> {
  const [timer, settings, tasks, notes] = await Promise.all([
    tx.objectStore("timer").get(KEY) as Promise<unknown>,
    tx.objectStore("settings").get(KEY) as Promise<unknown>,
    tx.objectStore("tasks").getAll(),
    tx.objectStore("notes").getAll(),
  ]);
  const { state, revision } = timer === undefined
    ? {
        state: createIdleTimer(),
        revision: 0,
      }
    : parseTimer(timer);

  return {
    timer: state,
    revision,
    settings: settings === undefined
      ? DEFAULT_SETTINGS
      : parseSettings(settings),
    tasks: tasks.map(parseTask),
    notes: notes.map(parseNote),
    oldIntention: hasOldIntention(settings),
  };
}

/** Writes only what differs from the saved data. */
async function write(tx: WriteTransaction, saved: SavedData, { timer, settings, tasks, notes }: FlowData): Promise<SavedData> {
  const revision = timer === saved.timer
    ? saved.revision
    : saved.revision + 1;

  if (timer !== saved.timer) {
    await tx.objectStore("timer").put({ schemaVersion: TIMER_VERSION, revision, state: timer }, KEY);
  }

  if (settings !== saved.settings) {
    await tx.objectStore("settings").put({ ...settings, schemaVersion: SETTINGS_VERSION }, KEY);
  }

  await writeRecords(tx.objectStore("tasks"), saved.tasks, tasks);
  await writeRecords(tx.objectStore("notes"), saved.notes, notes);

  return {
    timer,
    revision,
    settings,
    tasks,
    notes,
  };
}

type RecordStore<Item> = {
  put: (item: Item & { schemaVersion: number }) => Promise<unknown>;
  delete: (id: string) => Promise<void>;
};

async function writeRecords<Item extends { id: string }>(store: RecordStore<Item>, saved: Item[], next: Item[]) {
  if (saved === next) {
    return;
  }

  const before = new Set(saved);
  const kept = new Set(next.map(item => item.id));

  await Promise.all([
    ...next.filter(item => !before.has(item)).map(item => store.put({ ...item, schemaVersion: SCHEMA_VERSION })),
    ...saved.filter(item => !kept.has(item.id)).map(item => store.delete(item.id)),
  ]);
}

/**
 * Before tasks existed the timer had only a text. It becomes the first task
 * and stays in the timer. A focus session that is not over yet, or was just
 * completed, belongs to it.
 */
function nameOldIntention({ oldIntention, ...saved }: SavedWithOrigin, now: number) {
  if (!oldIntention) {
    return { data: saved, credit: null };
  }

  const taskId = createId();
  // Only the first workspace can come from before tasks.
  const { id: workspaceId, intention } = openWorkspace(saved.settings);

  return applyChange(saved, {
    timer: saved.timer.status === "idle"
      ? undefined
      : { type: "set-task", intervalId: saved.timer.interval.id, taskId },
    task: {
      type: "add",
      id: taskId,
      workspaceId,
      title: intention,
      column: "progress",
    },
    settings: {
      workspaces: {
        [workspaceId]: { intention: "", taskId },
      },
    },
  }, now);
}
