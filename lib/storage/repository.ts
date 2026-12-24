import type { DBSchema, IDBPDatabase } from "idb";

import { openDB } from "idb";

import type { FocusRecord, TimerCommand, TimerState } from "@/lib/timer/timer";

import { createIdleTimer, transition } from "@/lib/timer/timer";

import type { Settings, StoredCompletion, StoredSettings, StoredTimer } from "./schema";

import { DEFAULT_SETTINGS, parseSettings, parseTimer, SCHEMA_VERSION, SETTINGS_VERSION } from "./schema";

const DATABASE_VERSION = 1;
const DEFAULT_NAME = "flow";
const KEY = "current";

type FlowDatabase = DBSchema & {
  settings: { key: string; value: StoredSettings };
  timer: { key: string; value: StoredTimer };
  completions: { key: string; value: StoredCompletion };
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
  settings: Partial<Settings>;
  /** True if saved data had been read before saving stopped. */
  knewSaved: boolean;
};

export type SavedTimer = { timer: TimerState; revision: number };
export type SavedData = SavedTimer & { settings: Settings };

export type Repository = ReturnType<typeof createRepository>;

export function createRepository(name: DatabaseName) {
  let connection: Promise<IDBPDatabase<FlowDatabase>> | null = null;

  function close() {
    connection?.then(database => database.close(), () => {});
    connection = null;
  }

  function open(databaseName: string) {
    return openDB<FlowDatabase>(databaseName, DATABASE_VERSION, {
      upgrade(database) {
        database.createObjectStore("settings");
        database.createObjectStore("timer");
        database.createObjectStore("completions", { keyPath: "intervalId" });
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
   * Applies a command to the saved timer, not to the caller's copy, in one
   * transaction. Two tabs therefore take turns, and a completed session is
   * recorded once.
   */
  async function applyCommand(command: TimerCommand, now: number): Promise<SavedTimer> {
    const tx = (await connect()).transaction(["timer", "completions"], "readwrite");

    return guard(tx, async () => {
      const saved = await readTimer(tx.objectStore("timer"));
      const { state, credit } = transition(saved.timer, command, now);

      if (state === saved.timer) {
        return saved;
      }

      const next = { timer: state, revision: saved.revision + 1 };

      await tx.objectStore("timer").put(toStoredTimer(next), KEY);

      if (credit) {
        await tx.objectStore("completions").put({ ...credit, schemaVersion: SCHEMA_VERSION });
      }

      return next;
    });
  }

  async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
    const tx = (await connect()).transaction("settings", "readwrite");

    return guard(tx, async () => {
      const settings = {
        ...await readSettings(tx.store),
        ...patch,
      };

      await tx.store.put({ ...settings, schemaVersion: SETTINGS_VERSION }, KEY);

      return settings;
    });
  }

  /** Reads everything, settles an expired interval and adds what was not saved yet. */
  async function load(unsaved: Unsaved, now: number): Promise<SavedData> {
    const tx = (await connect()).transaction(["settings", "timer", "completions"], "readwrite");

    return guard(tx, async () => {
      const timers = tx.objectStore("timer");
      const completions = tx.objectStore("completions");
      const saved = await readTimer(timers);
      const settings = {
        ...await readSettings(tx.objectStore("settings")),
        ...unsaved.settings,
      };

      // If the saved timer was known, the unsaved one already continues it.
      const settled = unsaved.knewSaved
        ? { state: saved.timer, credit: null }
        : transition(saved.timer, { type: "reconcile" }, now);

      const credits = new Map(
        [settled.credit, ...unsaved.credits]
          .filter(credit => credit !== null)
          .map(credit => [credit.intervalId, credit]),
      );

      let completedFocusCount = saved.timer.completedFocusCount;

      for (const [id, credit] of credits) {
        if (await completions.getKey(id) === undefined) {
          await completions.put({ ...credit, schemaVersion: SCHEMA_VERSION });
          completedFocusCount += 1;
        }
      }

      if (Object.keys(unsaved.settings).length > 0) {
        await tx.objectStore("settings").put({ ...settings, schemaVersion: SETTINGS_VERSION }, KEY);
      }

      if (settled.state === saved.timer && !unsaved.timer && credits.size === 0) {
        return { ...saved, settings };
      }

      const next = {
        timer: {
          ...(unsaved.timer ?? settled.state),
          completedFocusCount,
        },
        revision: saved.revision + 1,
      };

      await timers.put(toStoredTimer(next), KEY);

      return { ...next, settings };
    });
  }

  /** Switches to a new database and leaves the old one as it is. */
  async function startFresh() {
    const freshName = `${DEFAULT_NAME}-${Date.now()}`;
    const fresh = open(freshName);

    await fresh;
    name.write(freshName);
    close();
    connection = fresh;
  }

  return {
    applyCommand,
    saveSettings,
    load,
    startFresh,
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

type Reader = { get: (key: string) => Promise<unknown> };

async function readTimer(store: Reader): Promise<SavedTimer> {
  const value = await store.get(KEY);

  if (value === undefined) {
    return {
      timer: createIdleTimer(),
      revision: 0,
    };
  }

  const { state, revision } = parseTimer(value);

  return { timer: state, revision };
}

async function readSettings(store: Reader): Promise<Settings> {
  const value = await store.get(KEY);

  return value === undefined
    ? DEFAULT_SETTINGS
    : parseSettings(value);
}

function toStoredTimer({ timer, revision }: SavedTimer): StoredTimer {
  return { schemaVersion: SCHEMA_VERSION, revision, state: timer };
}
