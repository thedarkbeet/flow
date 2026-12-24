import type { TimerCommand, TimerState } from "@/lib/timer/timer";

import { createIdleTimer, transition } from "@/lib/timer/timer";

import type { Repository, SavedData, SavedTimer, Unsaved } from "./repository";
import type { Settings } from "./schema";

import { DEFAULT_SETTINGS, UnreadableDataError } from "./schema";
import { createTabLock } from "./tab-lock";

export type SavingProblem = "unavailable" | "unreadable";

export type FlowSnapshot = {
  loading: boolean;
  timer: TimerState;
  settings: Settings;
  /** Why changes stay in this tab only, or null while they are saved. */
  problem: SavingProblem | null;
  /** Another tab controls the timer. This one only shows it. */
  readOnly: boolean;
};

export const INITIAL_SNAPSHOT: FlowSnapshot = {
  loading: true,
  timer: createIdleTimer(),
  settings: DEFAULT_SETTINGS,
  problem: null,
  readOnly: false,
};

type Message
  = | { type: "hello" }
    | { type: "state"; timer: TimerState; settings: Settings; unsaved: Unsaved | null };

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
  let pendingSettings: Partial<Settings> = {};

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

  function broadcast() {
    channel?.postMessage({
      type: "state",
      timer: snapshot.timer,
      settings: snapshot.settings,
      unsaved,
    } satisfies Message);
  }

  /** Keeps the current timer object when nothing changed, which avoids rerenders. */
  function adoptTimer(saved: SavedTimer): boolean {
    if (saved.revision === revision) {
      return false;
    }

    revision = saved.revision;
    update({ timer: saved.timer });

    return true;
  }

  function adopt(saved: SavedData): boolean {
    const settings = {
      ...saved.settings,
      ...pendingSettings,
    };
    const settingsChanged = JSON.stringify(settings) !== JSON.stringify(snapshot.settings);

    if (settingsChanged) {
      update({ settings });
    }

    return adoptTimer(saved) || settingsChanged;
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

  function applyInMemory(command: TimerCommand, at: number) {
    const { state, credit } = transition(snapshot.timer, command, at);

    if (state === snapshot.timer) {
      return;
    }

    // A read-only tab follows the clock, but the other tab does the counting.
    if (unsaved && !snapshot.readOnly) {
      unsaved = {
        ...unsaved,
        timer: state,
        credits: credit
          ? [...unsaved.credits, credit]
          : unsaved.credits,
      };
    }

    update({ timer: state });

    if (!snapshot.readOnly) {
      broadcast();
    }
  }

  function send(command: TimerCommand): Promise<void> {
    const at = now();

    return enqueue(async () => {
      if (!unsaved) {
        try {
          if (adoptTimer(await repository.applyCommand(command, at))) {
            broadcast();
          }

          return;
        }
        catch (error) {
          await stopSaving(error);
        }
      }

      if (!snapshot.readOnly || command.type === "reconcile") {
        applyInMemory(command, at);
      }
    });
  }

  /** Shows the change at once. Changes made during a write are saved together. */
  function changeSettings(patch: Partial<Settings>): Promise<void> {
    pendingSettings = {
      ...pendingSettings,
      ...patch,
    };
    update({
      settings: {
        ...snapshot.settings,
        ...patch,
      },
    });

    return enqueue(async () => {
      const writing = pendingSettings;

      pendingSettings = {};

      if (Object.keys(writing).length === 0) {
        return;
      }

      if (!unsaved) {
        try {
          await repository.saveSettings(writing);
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
          settings: {
            ...unsaved.settings,
            ...writing,
          },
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
        update({ timer: message.timer, settings: message.settings });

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
    send,
    changeSettings,
    /** Catches up after the tab was hidden or the computer slept. */
    refresh: () => enqueue(async () => {
      if (unsaved) {
        applyInMemory({ type: "reconcile" }, now());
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
    /** Another tab switched to a new database. */
    reopen: () => enqueue(async () => {
      repository.close();
      revision = -1;
      await load();
    }),
  };
}

export type FlowStore = ReturnType<typeof createFlowStore>;

function toProblem(error: unknown): SavingProblem {
  const unreadable = error instanceof UnreadableDataError
    || (error instanceof Error && error.name === "VersionError")
    // A database without the expected stores.
    || (error instanceof Error && error.name === "NotFoundError");

  return unreadable ? "unreadable" : "unavailable";
}
