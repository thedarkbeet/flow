import type { Note, NoteCommand } from "@/lib/notes/notes";
import type { Task, TaskCommand } from "@/lib/tasks/tasks";
import type { FocusRecord, TimerCommand, TimerState } from "@/lib/timer/timer";
import type { Settings, SettingsPatch } from "@/lib/workspaces/settings";
import type { Workspace, WorkspaceCommand } from "@/lib/workspaces/workspaces";

import { applyNoteCommand } from "@/lib/notes/notes";
import { applyTaskCommand, findTask, isOpen } from "@/lib/tasks/tasks";
import { createIdleTimer, transition } from "@/lib/timer/timer";
import { applyPatch, findWorkspace } from "@/lib/workspaces/settings";
import { DEFAULT_WORKSPACE_SETTINGS, findName, normalizeName } from "@/lib/workspaces/workspaces";

/** Everything a tab shows. Completed sessions stay in storage. */
export type FlowData = {
  timer: TimerState;
  settings: Settings;
  tasks: Task[];
  notes: Note[];
};

/** Parts that belong together, such as a session and the new task it is for. */
export type Change = {
  timer?: TimerCommand;
  task?: TaskCommand;
  note?: NoteCommand;
  workspace?: WorkspaceCommand;
  settings?: SettingsPatch;
};

/** Parts of the data that did not change stay the same objects. */
export function applyChange(data: FlowData, change: Change, now: number): { data: FlowData; credit: FocusRecord | null } {
  // Another tab deleted the workspace that this session was meant for.
  const command = change.timer?.type === "start-focus" && !findWorkspace(data.settings, change.timer.workspaceId)
    ? { type: "reconcile" } as const
    : change.timer;

  const { state: timer, credit } = command
    ? transition(data.timer, command, now)
    : { state: data.timer, credit: null };

  // Another tab was first. The new task that came with this command is not wanted either.
  if (change.timer && isRefused(timer, change.timer)) {
    return {
      data: { ...data, timer },
      credit,
    };
  }

  // A new workspace exists before it is opened.
  const records = applyRecords({ ...data, timer }, change, now);

  return {
    data: {
      ...records,
      settings: change.settings
        ? applyPatch(records.settings, change.settings)
        : records.settings,
    },
    credit,
  };
}

/** The parts of a change that can be repeated later, on data that has moved on. */
export type RecordChange = Pick<Change, "workspace" | "task" | "note">;

export function applyRecords(data: FlowData, { workspace, task, note }: RecordChange, now: number): FlowData {
  const next = workspace
    ? applyWorkspaceCommand(data, workspace)
    : data;

  // Nothing is added to a workspace that is gone.
  const lost = (id: string) => !findWorkspace(next.settings, id);

  return {
    ...next,
    tasks: task && !(task.type === "add" && lost(task.workspaceId))
      ? applyTaskCommand(next.tasks, task, now)
      : next.tasks,
    notes: note && !(note.type === "save" && lost(note.workspaceId))
      ? applyNoteCommand(next.notes, note, now)
      : next.notes,
  };
}

function applyWorkspaceCommand(data: FlowData, command: WorkspaceCommand): FlowData {
  const { settings } = data;
  const { workspaces } = settings;

  if (command.type === "delete") {
    return whyKept(data, command.id) === null
      ? deleteWorkspace(data, command.id)
      : data;
  }

  const name = normalizeName(command.name);
  const existing = findWorkspace(settings, command.id);

  if (name === "" || findName(workspaces, name, command.id)) {
    return data;
  }

  if (command.type === "create") {
    return existing
      ? data
      : {
          ...data,
          settings: {
            ...settings,
            workspaces: [
              ...workspaces,
              {
                id: command.id,
                name,
                ...DEFAULT_WORKSPACE_SETTINGS,
                ...command.settings,
              },
            ],
          },
        };
  }

  return !existing || existing.name === name
    ? data
    : {
        ...data,
        settings: {
          ...settings,
          workspaces: workspaces.map(workspace => workspace === existing
            ? { ...workspace, name }
            : workspace),
        },
      };
}

/** Why a workspace cannot be deleted now, or null if it can. */
export function whyKept({ timer, settings }: Pick<FlowData, "timer" | "settings">, id: string): "missing" | "last" | "session" | null {
  if (!findWorkspace(settings, id)) {
    return "missing";
  }

  if (settings.workspaces.length === 1) {
    return "last";
  }

  return (timer.status === "running" || timer.status === "paused") && timer.interval.workspaceId === id
    ? "session"
    : null;
}

/** Its completed sessions stay in storage. */
function deleteWorkspace({ timer, settings, tasks, notes }: FlowData, id: string): FlowData {
  const { workspaces } = settings;
  const index = workspaces.findIndex(workspace => workspace.id === id);
  const neighbor = workspaces[index - 1] ?? workspaces[index + 1]!;
  const { [id]: count, ...focusCounts } = timer.focusCounts;

  // The result on the screen would offer a break with lengths that are gone.
  const showsResult = timer.status === "completed" && timer.interval.workspaceId === id;

  return {
    timer: showsResult || count !== undefined
      ? showsResult
        ? createIdleTimer(focusCounts)
        : { ...timer, focusCounts }
      : timer,
    settings: {
      ...settings,
      workspaceId: settings.workspaceId === id
        ? neighbor.id
        : settings.workspaceId,
      workspaces: workspaces.filter(workspace => workspace.id !== id),
    },
    tasks: tasks.filter(task => task.workspaceId !== id),
    notes: notes.filter(note => note.workspaceId !== id),
  };
}

function isRefused(timer: TimerState, command: TimerCommand): boolean {
  const interval = timer.status === "idle"
    ? null
    : timer.interval;

  return (command.type === "start-focus" && interval?.id !== command.id)
    || (command.type === "set-task" && interval?.taskId !== command.taskId);
}

type Chosen = { settings: Pick<Workspace, "taskId">; tasks: Task[] };

/** The task that the timer shows: of the current focus session, otherwise the chosen one. */
export function taskInTimer({ timer, settings, tasks }: Chosen & { timer: TimerState }): Task | undefined {
  if (timer.status !== "idle" && timer.interval.kind === "focus") {
    return findTask(tasks, timer.interval.taskId);
  }

  return chosenTask({ settings, tasks });
}

/** The task that the next session is for. A finished one no longer counts. */
export function chosenTask({ settings, tasks }: Chosen): Task | undefined {
  const task = findTask(tasks, settings.taskId);

  return task && isOpen(task)
    ? task
    : undefined;
}
