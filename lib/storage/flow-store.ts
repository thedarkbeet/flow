import type { TimerCommand } from "@/lib/timer/timer";
import type { SettingsPatch } from "@/lib/workspaces/settings";

import { createIdleTimer } from "@/lib/timer/timer";
import { applyPatch, DEFAULT_SETTINGS, mergePatches } from "@/lib/workspaces/settings";

import type { Backup } from "./backup";
import type { Change, FlowData } from "./flow-data";
import type { Repository, SavedData, Unsaved } from "./repository";

import { applyChange } from "./flow-data";
import { UnreadableDataError } from "./schema";
import { createTabLock } from "./tab-lock";

export type SavingProblem = "unavailable" | "unreadable";

export type FlowSnapshot = FlowData & {
  loading: boolean;
  /** Why changes stay in this tab only, or null while they are saved. */
  problem: SavingProblem | null;
  /** Another tab controls the timer. This one only shows it. */
  readOnly: boolean;
};

export const INITIAL_SNAPSHOT: FlowSnapshot = {
  loading: true,
  timer: createIdleTimer(),
  settings: DEFAULT_SETTINGS,
  tasks: [],
  notes: [],
  problem: null,
  readOnly: false,
};

type Message
  = | { type: "hello" }
    | { type: "state"; data: FlowData; unsaved: Unsaved | null };

export type Channel = Pick<BroadcastChannel, "postMessage" | "close"> & {
  onmessage: ((event: MessageEvent<Message>) => void) | null;
};

type FlowStoreOptions = {
  repository: Repository;
  locks?: LockManager;
  openChannel: () => Channel | null;
  now?: () => number;
};

const NOTHING_UNSAVED: Unsaved = {
  timer: null,
  credits: [],
  settings: {},
  changes: [],
  knewSaved: false,
};

/**
 * Keeps one tab in step with storage and with the other tabs. Storage holds
 * the truth. When it fails, the tab continues in memory and says so.
 */
export function createFlowStore({ repository, locks, openChannel, now = Date.now }: FlowStoreOptions) {
  const listeners = new Set<() => void>();
  const lock = createTabLock(locks);

  let snapshot = INITIAL_SNAPSHOT;
  let revision = -1;
  let channel: Channel | null = null;
  let queue = Promise.resolve();

  // Null while everything is saved.
  let unsaved: Unsaved | null = null;

  // Settings that were changed here and are not written yet.
  let pendingSettings: SettingsPatch = {};

  function update(patch: Partial<FlowSnapshot>) {
    const changed = Object.entries(patch)
      .some(([key, value]) => snapshot[key as keyof FlowSnapshot] !== value);

    if (changed) {
      snapshot = {
        ...snapshot,
        ...patch,
      };
      listeners.forEach(listener => listener());
    }
  }

  function enqueue(task: () => Promise<void>): Promise<void> {
    queue = queue.then(task);

    return queue;
  }

  /** Like enqueue, but a failure reaches the caller and not the queue. */
  function enqueueResult<Result>(task: () => Promise<Result>): Promise<Result> {
    const result = queue.then(task);

    queue = result.then(() => {}, () => {});

    return result;
  }

  function broadcast() {
    const { timer, settings, tasks, notes } = snapshot;

    channel?.postMessage({
      type: "state",
      data: { timer, settings, tasks, notes },
      unsaved,
    } satisfies Message);
  }

  /** Keeps the current objects where nothing changed, which avoids rerenders. */
  function adopt(saved: SavedData): boolean {
    const before = snapshot;
    const settings = applyPatch(saved.settings, pendingSettings);

    update({
      timer: saved.revision === revision
        ? before.timer
        : saved.timer,
      settings: keepIfEqual(before.settings, settings),
      tasks: keepIfEqual(before.tasks, saved.tasks),
      notes: keepIfEqual(before.notes, saved.notes),
    });
    revision = saved.revision;

    return snapshot !== before;
  }

  /** Continues in memory. Without sole control the tab becomes read-only. */
  async function stopSaving(error: unknown) {
    unsaved ??= { ...NOTHING_UNSAVED, knewSaved: revision >= 0 };

    const alone = await lock.claim(() => {
      void enqueue(async () => {
        update({ readOnly: false });
        await load();
      });
    });

    update({
      loading: false,
      problem: toProblem(error),
      readOnly: !alone,
    });

    if (!alone) {
      channel?.postMessage({ type: "hello" } satisfies Message);
    }
  }

  /** Reads storage and hands over what was not saved. Also the way back from a failure. */
  async function load() {
    try {
      const saved = await repository.load(unsaved ?? NOTHING_UNSAVED, now());
      const recovered = unsaved !== null;

      lock.share();
      unsaved = null;

      const changed = adopt(saved);

      update({ loading: false, problem: null, readOnly: false });

      if (recovered || changed) {
        broadcast();
      }
    }
    catch (error) {
      if (unsaved) {
        update({
          problem: toProblem(error),
        });
      }
      else {
        await stopSaving(error);
      }
    }
  }

  function applyInMemory(change: Change, at: number) {
    const { data, credit } = applyChange(snapshot, change, at);
    const { timer } = data;

    // A read-only tab follows the clock, but the other tab does the counting.
    if (unsaved && !snapshot.readOnly) {
      unsaved = {
        ...unsaved,
        timer: timer === snapshot.timer
          ? unsaved.timer
          : timer,
        credits: credit
          ? [...unsaved.credits, credit]
          : unsaved.credits,
        settings: change.settings && data.settings !== snapshot.settings
          ? mergePatches(unsaved.settings, change.settings)
          : unsaved.settings,
        changes: changesRecords(snapshot, data, change)
          ? addChange(unsaved.changes, change, at)
          : unsaved.changes,
      };
    }

    const before = snapshot;

    update(data);

    if (snapshot !== before && !snapshot.readOnly) {
      broadcast();
    }
  }

  /**
   * Saves the change, or keeps it in this tab while nothing can be saved.
   * Resolves to false if another tab is in control and the change was dropped.
   */
  function apply(change: Change): Promise<boolean> {
    const at = now();

    return enqueueResult(async () => {
      if (!unsaved) {
        try {
          if (adopt(await repository.apply(change, at))) {
            broadcast();
          }

          return true;
        }
        catch (error) {
          await stopSaving(error);
        }
      }
      else if (change.note && !snapshot.readOnly) {
        // Text is worth another attempt with every change.
        applyInMemory(change, at);
        await load();

        return true;
      }

      if (!snapshot.readOnly || change.timer?.type === "reconcile") {
        applyInMemory(change, at);
      }

      return !snapshot.readOnly;
    });
  }

  /** Shows the change at once. Changes made during a write are saved together. */
  function changeSettings(patch: SettingsPatch): Promise<void> {
    pendingSettings = mergePatches(pendingSettings, patch);
    update({
      settings: applyPatch(snapshot.settings, patch),
    });

    return enqueue(async () => {
      const writing = pendingSettings;

      pendingSettings = {};

      if (Object.keys(writing).length === 0) {
        return;
      }

      if (!unsaved) {
        try {
          adopt(await repository.apply({ settings: writing }, now()));
          broadcast();

          return;
        }
        catch (error) {
          await stopSaving(error);
        }
      }

      if (unsaved && !snapshot.readOnly) {
        unsaved = {
          ...unsaved,
          settings: mergePatches(unsaved.settings, writing),
        };
        broadcast();
      }
    });
  }

  function receive(message: Message) {
    void enqueue(async () => {
      if (message.type === "hello") {
        if (!snapshot.readOnly && !snapshot.loading) {
          broadcast();
        }
      }
      else if (!unsaved) {
        await load();
      }
      else if (snapshot.readOnly) {
        unsaved = message.unsaved ?? { ...NOTHING_UNSAVED, knewSaved: true };
        revision = -1;
        update(message.data);

        // The other tab can save, so perhaps this one can too.
        if (!message.unsaved) {
          await load();
        }
      }
    });
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    start() {
      channel = openChannel();

      if (channel) {
        channel.onmessage = event => receive(event.data);
      }

      void enqueue(load);
    },
    stop() {
      channel?.close();
      channel = null;
      lock.letGo();
      repository.close();
    },
    apply,
    send: (command: TimerCommand) => apply({ timer: command }),
    changeSettings,
    /** Text that would be lost with this tab. */
    hasUnsavedNotes: () => !snapshot.readOnly
      && unsaved !== null
      && unsaved.changes.some(({ change }) => change.note),
    /** Catches up after the tab was hidden or the computer slept. */
    refresh: () => enqueue(async () => {
      if (unsaved) {
        applyInMemory({
          timer: { type: "reconcile" },
        }, now());
      }
      else {
        await load();
      }
    }),
    retry: () => enqueue(load),
    startFresh: () => enqueue(async () => {
      try {
        await repository.startFresh();
      }
      catch (error) {
        update({
          problem: toProblem(error),
        });

        return;
      }

      revision = -1;
      await load();
    }),
    /** Fails while nothing can be saved, because sessions cannot be read then. */
    collect(): Promise<Backup> {
      return enqueueResult(() => {
        if (unsaved) {
          throw new Error("Storage is not available");
        }

        return repository.collect(now());
      });
    },
    /** Rejects and changes nothing if the backup cannot be saved. */
    restore(backup: Backup): Promise<void> {
      return enqueueResult(async () => {
        // Another tab may have started a session meanwhile.
        const { timer } = await repository.load(NOTHING_UNSAVED, now());

        if (unsaved || timer.status === "running" || timer.status === "paused") {
          throw new Error("Not now");
        }

        await repository.restore(backup);
        revision = -1;
        await load();
      });
    },
    /** Another tab switched to a new database. */
    reopen: () => enqueue(async () => {
      repository.close();
      revision = -1;
      await load();
    }),
  };
}

export type FlowStore = ReturnType<typeof createFlowStore>;

function changesRecords(before: FlowData, after: FlowData, change: Change): boolean {
  return before.tasks !== after.tasks
    || before.notes !== after.notes
    || (change.workspace !== undefined && before.settings.workspaces !== after.settings.workspaces);
}

/** Typing saves the same note many times, so only the latest text is kept. */
function addChange(changes: Unsaved["changes"], { workspace, task, note }: Change, at: number): Unsaved["changes"] {
  const last = changes.at(-1);
  const previous = last?.change.note;

  return note?.type === "save" && previous?.type === "save" && previous.id === note.id
    ? [
        ...changes.slice(0, -1),
        {
          // The base is what storage has, not what this tab had in between.
          change: {
            note: { ...note, base: previous.base },
          },
          at,
        },
      ]
    : [
        ...changes,
        {
          change: { workspace, task, note },
          at,
        },
      ];
}

function keepIfEqual<Value>(current: Value, next: Value): Value {
  return JSON.stringify(current) === JSON.stringify(next)
    ? current
    : next;
}

function toProblem(error: unknown): SavingProblem {
  const unreadable = error instanceof UnreadableDataError
    || (error instanceof Error && error.name === "VersionError")
    // A database without the expected stores.
    || (error instanceof Error && error.name === "NotFoundError");

  return unreadable ? "unreadable" : "unavailable";
}
