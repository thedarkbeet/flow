import type { Note, NoteCommand } from "@/lib/notes/notes";
import type { Task, TaskCommand } from "@/lib/tasks/tasks";
import type { FocusRecord, TimerCommand, TimerState } from "@/lib/timer/timer";

import { applyNoteCommand } from "@/lib/notes/notes";
import { applyTaskCommand, findTask, isOpen } from "@/lib/tasks/tasks";
import { transition } from "@/lib/timer/timer";

import type { Settings } from "./schema";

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
  settings?: Partial<Settings>;
};

/** Parts of the data that did not change stay the same objects. */
export function applyChange(data: FlowData, change: Change, now: number): { data: FlowData; credit: FocusRecord | null } {
  const { state: timer, credit } = change.timer
    ? transition(data.timer, change.timer, now)
    : { state: data.timer, credit: null };

  // Another tab was first. The new task that came with this command is not wanted either.
  if (change.timer && isRefused(timer, change.timer)) {
    return {
      data: { ...data, timer },
      credit,
    };
  }

  return {
    data: {
      timer,
      settings: change.settings
        ? {
            ...data.settings,
            ...change.settings,
          }
        : data.settings,
      tasks: change.task
        ? applyTaskCommand(data.tasks, change.task, now)
        : data.tasks,
      notes: change.note
        ? applyNoteCommand(data.notes, change.note, now)
        : data.notes,
    },
    credit,
  };
}

function isRefused(timer: TimerState, command: TimerCommand): boolean {
  const interval = timer.status === "idle"
    ? null
    : timer.interval;

  return (command.type === "start-focus" && interval?.id !== command.id)
    || (command.type === "set-task" && interval?.taskId !== command.taskId);
}

/** The task that the timer shows: of the current focus session, otherwise the chosen one. */
export function taskInTimer({ timer, settings, tasks }: Pick<FlowData, "timer" | "settings" | "tasks">): Task | undefined {
  if (timer.status !== "idle" && timer.interval.kind === "focus") {
    return findTask(tasks, timer.interval.taskId);
  }

  return chosenTask({ settings, tasks });
}

/** The task that the next session is for. A finished one no longer counts. */
export function chosenTask({ settings, tasks }: Pick<FlowData, "settings" | "tasks">): Task | undefined {
  const task = findTask(tasks, settings.taskId);

  return task && isOpen(task)
    ? task
    : undefined;
}
