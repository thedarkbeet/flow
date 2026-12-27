import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import type { SoundSettings } from "@/lib/audio/mix";
import type { MusicSettings } from "@/lib/music/music";
import type { NoteCommand } from "@/lib/notes/notes";
import type { Weather } from "@/lib/scenes/weather";
import type { Channel, FlowStore } from "@/lib/storage/flow-store";
import type { Task, TaskCommand } from "@/lib/tasks/tasks";
import type { Durations } from "@/lib/timer/durations";
import type { Panels } from "@/lib/windows/windows";
import type { WorkspaceSettings } from "@/lib/workspaces/workspaces";

import { createId } from "@/lib/id";
import { chosenTask, taskInTimer, whyKept } from "@/lib/storage/flow-data";
import { createFlowStore, INITIAL_SNAPSHOT } from "@/lib/storage/flow-store";
import { createRepository } from "@/lib/storage/repository";
import { findOpenTitle, normalizeTitle, tasksOf } from "@/lib/tasks/tasks";
import { remainingMs } from "@/lib/timer/timer";
import { findWorkspace, openWorkspace, patchSounds, toOpenSettings } from "@/lib/workspaces/settings";

import { onEverySecond } from "./use-remaining-seconds";

const DATABASE_NAME_KEY = "flow:database";

/** Connects the workspace to saved data and to the clock. */
export function useTimer() {
  const [store] = useState(createBrowserStore);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, () => INITIAL_SNAPSHOT);
  const { timer, settings: saved, tasks: allTasks, notes: allNotes } = snapshot;
  const workspace = openWorkspace(saved);
  const settings = useMemo(() => toOpenSettings(saved), [saved]);
  const tasks = useMemo(() => tasksOf(allTasks, workspace.id), [allTasks, workspace.id]);
  const notes = useMemo(() => allNotes.filter(note => note.workspaceId === workspace.id), [allNotes, workspace.id]);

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

  // A session keeps its workspace while another one is open. After a break
  // the next session is for the open one.
  const breakIsOver = timer.status === "completed" && timer.interval.kind !== "focus";
  const owner = timer.status === "idle" || breakIsOver
    ? workspace
    : findWorkspace(saved, timer.interval.workspaceId) ?? workspace;

  const change = (patch: Partial<WorkspaceSettings>, id = workspace.id) =>
    store.changeSettings({
      workspaces: { [id]: patch },
    });

  return {
    ...snapshot,
    /** Of the open workspace, with what all of them share. */
    settings,
    tasks,
    notes,
    workspace,
    workspaces: saved.workspaces,
    /** The workspace that the timer works for. */
    owner,
    elsewhere: owner !== workspace,
    /** The task that the timer shows. It can belong to another workspace. */
    currentTask: taskInTimer({ timer, settings, tasks: allTasks }),
    countRecords: (id: string) => ({
      tasks: tasksOf(allTasks, id),
      notes: allNotes.filter(note => note.workspaceId === id).length,
    }),
    whyKept: (id: string) => whyKept({ timer, settings: saved }, id),
    openWorkspace: (workspaceId: string) => store.changeSettings({ workspaceId }),
    /** Resolves to false if the name was taken meanwhile. */
    createWorkspace: async (name: string, initial: Partial<WorkspaceSettings>, open: boolean) => {
      const id = createId();

      await store.apply({
        workspace: {
          type: "create",
          id,
          name,
          settings: initial,
        },
        settings: open
          ? { workspaceId: id }
          : undefined,
      });

      return findWorkspace(store.getSnapshot().settings, id) !== undefined;
    },
    renameWorkspace: (id: string, name: string) =>
      store.apply({
        workspace: { type: "rename", id, name },
      }),
    /** Resolves to the name of the workspace that is open afterwards, or null if this one had to stay. */
    deleteWorkspace: async (id: string) => {
      await store.apply({
        timer: { type: "reconcile" },
        workspace: { type: "delete", id },
      });

      const { settings: left } = store.getSnapshot();

      return findWorkspace(left, id)
        ? null
        : openWorkspace(left).name;
    },
    changePanels: (update: (panels: Panels) => Panels) => {
      // Two changes can come before the next render.
      const { panels } = findWorkspace(store.getSnapshot().settings, workspace.id) ?? workspace;
      const next = update(panels);

      // Every press in a window brings it to the front, and most change nothing.
      if (JSON.stringify(next) !== JSON.stringify(panels)) {
        void change({ panels: next });
      }
    },
    getWorkspaceId: () => store.getSnapshot().settings.workspaceId,
    setIntention: (intention: string) => change({ intention }),
    setNotify: (notify: boolean) => store.changeSettings({ notify }),
    setScene: (scene: string) => change({ scene }),
    setWeather: (weather: Partial<Weather>) =>
      change({
        weather: {
          ...settings.weather,
          ...weather,
        },
      }),
    setSounds: (sounds: SoundSettings) => store.changeSettings(patchSounds(workspace.id, sounds)),
    /** The change starts from the latest list, because names of links arrive late. */
    changeMusic: (update: (music: MusicSettings) => MusicSettings) =>
      store.changeSettings({
        music: update(store.getSnapshot().settings.music),
      }),
    chooseMusic: (musicId: string | null) => change({ musicId }),
    setDuration: (key: keyof Durations, value: number) =>
      change({
        durations: { ...settings.durations, [key]: value },
      }),
    /** Typed text becomes a task at the same moment. */
    startFocus: () => {
      const { taskId, task } = nameTask(tasks, workspace.id, settings.intention, chosenTask({ settings, tasks }));

      return store.apply({
        timer: {
          type: "start-focus",
          id: createId(),
          durationMs: settings.durations.focus,
          workspaceId: workspace.id,
          taskId,
        },
        task,
        settings: {
          workspaces: {
            [workspace.id]: { intention: "", taskId: taskId ?? null },
          },
        },
      });
    },
    /** Names a session that was started without a task. */
    nameSession: (title: string, chosen?: Task) => {
      const { taskId, task } = nameTask(tasksOf(allTasks, owner.id), owner.id, title, chosen);

      return taskId === undefined
        ? Promise.resolve()
        : store.apply({
            timer: { type: "set-task", intervalId, taskId },
            task,
            settings: {
              workspaces: {
                [owner.id]: { taskId },
              },
            },
          });
    },
    chooseTask: (taskId: string | null) => change({ intention: "", taskId }),
    changeTask: (task: TaskCommand) => store.apply({ task }),
    changeNote: (note: NoteCommand) => store.apply({ note }),
    hasUnsavedNotes: store.hasUnsavedNotes,
    getNotes: () => store.getSnapshot().notes,
    collectBackup: store.collect,
    restoreBackup: store.restore,
    startBreak: () => store.send({
      type: "start-break",
      intervalId,
      id: createId(),
      shortBreakMs: owner.durations.shortBreak,
      longBreakMs: owner.durations.longBreak,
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

/** The chosen task, an open one with the same title, or a new one in progress. */
function nameTask(tasks: Task[], workspaceId: string, text: string, chosen?: Task): { taskId?: string; task?: TaskCommand } {
  const title = normalizeTitle(text);
  const known = chosen ?? findOpenTitle(tasks, title);

  if (known) {
    return { taskId: known.id };
  }

  if (title === "") {
    return {};
  }

  const id = createId();

  return {
    taskId: id,
    task: {
      type: "add",
      id,
      workspaceId,
      title,
      column: "progress",
    },
  };
}
