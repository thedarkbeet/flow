import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { SoundSettings } from "@/lib/audio/mix";
import type { Weather } from "@/lib/scenes/weather";
import type { Channel, FlowStore } from "@/lib/storage/flow-store";
import type { Durations } from "@/lib/timer/durations";

import { createFlowStore, INITIAL_SNAPSHOT } from "@/lib/storage/flow-store";
import { createRepository } from "@/lib/storage/repository";
import { remainingMs } from "@/lib/timer/timer";

import { onEverySecond } from "./use-remaining-seconds";

// Reusable workspaces arrive in M6. Until then every interval belongs to this one.
const DEFAULT_WORKSPACE_ID = "default";

const DATABASE_NAME_KEY = "flow:database";

/** Connects the workspace to saved data and to the clock. */
export function useTimer() {
  const [store] = useState(createBrowserStore);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, () => INITIAL_SNAPSHOT);
  const { timer, settings } = snapshot;

  useStoreLifecycle(store);

  useEffect(
    () => onEverySecond(timer, () => {
      if (remainingMs(timer, Date.now()) === 0) {
        void store.send({ type: "reconcile" });
      }
    }),
    [store, timer],
  );

  const workerRef = useRef<Worker | null>(null);

  // Created before the first session, because a session must not need the network.
  useEffect(() => {
    if (typeof Worker === "undefined") {
      return;
    }

    const worker = new Worker(new URL("./expiry-worker.ts", import.meta.url));

    workerRef.current = worker;

    return () => {
      workerRef.current = null;
      worker.terminate();
    };
  }, []);

  useEffect(() => {
    const worker = workerRef.current;

    if (timer.status !== "running" || !worker) {
      return;
    }

    function check() {
      const remaining = remainingMs(timer, Date.now());

      // A timeout can end slightly before the deadline.
      if (remaining > 0) {
        worker!.postMessage(remaining);
      }
      else {
        void store.send({ type: "reconcile" });
      }
    }

    worker.onmessage = check;
    check();

    return () => {
      worker.onmessage = null;
      worker.postMessage(null);
    };
  }, [store, timer]);

  const intervalId = timer.status === "idle"
    ? ""
    : timer.interval.id;

  return {
    ...snapshot,
    setIntention: (intention: string) => store.changeSettings({ intention }),
    setNotify: (notify: boolean) => store.changeSettings({ notify }),
    setScene: (scene: string) => store.changeSettings({ scene }),
    setWeather: (weather: Partial<Weather>) =>
      store.changeSettings({
        weather: {
          ...settings.weather,
          ...weather,
        },
      }),
    setSounds: (sounds: SoundSettings) => store.changeSettings({ sounds }),
    setDuration: (key: keyof Durations, value: number) =>
      store.changeSettings({
        durations: { ...settings.durations, [key]: value },
      }),
    startFocus: () => store.send({
      type: "start-focus",
      id: createId(),
      durationMs: settings.durations.focus,
      workspaceId: DEFAULT_WORKSPACE_ID,
    }),
    startBreak: () => store.send({
      type: "start-break",
      intervalId,
      id: createId(),
      shortBreakMs: settings.durations.shortBreak,
      longBreakMs: settings.durations.longBreak,
    }),
    skipBreak: () => store.send({ type: "skip-break", intervalId }),
    pause: () => store.send({ type: "pause", intervalId }),
    resume: () => store.send({ type: "resume", intervalId }),
    reset: () => store.send({ type: "reset", intervalId }),
    retrySaving: store.retry,
    startFresh: store.startFresh,
  };
}

export type TimerControls = ReturnType<typeof useTimer>;

function useStoreLifecycle(store: FlowStore) {
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible") {
        void store.refresh();
      }
    }

    function onStorage(event: StorageEvent) {
      if (event.key === DATABASE_NAME_KEY) {
        void store.reopen();
      }
    }

    store.start();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    window.addEventListener("storage", onStorage);

    return () => {
      store.stop();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      window.removeEventListener("storage", onStorage);
    };
  }, [store]);
}

/** Touches no browser API until the store starts, so it also runs on the server. */
function createBrowserStore(): FlowStore {
  return createFlowStore({
    repository: createRepository({
      read: () => {
        try {
          return localStorage.getItem(DATABASE_NAME_KEY);
        }
        catch {
          return null;
        }
      },
      write: name => localStorage.setItem(DATABASE_NAME_KEY, name),
    }),
    // Missing without a secure context, whatever the types say.
    locks: (globalThis.navigator as Navigator | undefined)?.locks,
    openChannel: () => typeof BroadcastChannel === "undefined"
      ? null
      : new BroadcastChannel("flow") as Channel,
  });
}

/** Works without a secure context, unlike crypto.randomUUID. */
function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));

  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}
