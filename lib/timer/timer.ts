export type IntervalKind = "focus" | "short-break" | "long-break";

/** Snapshot taken at the start, so later changes to settings do not affect it. */
export type Interval = {
  id: string;
  kind: IntervalKind;
  durationMs: number;
  workspaceId: string;
  taskId?: string;
  startedAt: number;
};

type Progress = {
  /** Completed focus sessions by workspace ID. Every fourth one in a workspace earns a long break. */
  focusCounts: Record<string, number>;
};

export type TimerState = Progress & (
  | { status: "idle" }
  | { status: "running"; interval: Interval; deadline: number }
  | { status: "paused"; interval: Interval; remainingMs: number }
  | { status: "completed"; interval: Interval; completedAt: number }
);

/**
 * Commands other than a start name the interval they were meant for, so a
 * stale one from another tab cannot touch the interval that replaced it.
 */
export type TimerCommand
  = | { type: "reconcile" }
    | { type: "start-focus"; id: string; durationMs: number; workspaceId: string; taskId?: string }
    | { type: "start-break"; intervalId: string; id: string; shortBreakMs: number; longBreakMs: number }
    | { type: "skip-break"; intervalId: string }
    | { type: "pause"; intervalId: string }
    | { type: "resume"; intervalId: string }
    | { type: "reset"; intervalId: string }
    /** Names a focus session that was started without a task. */
    | { type: "set-task"; intervalId: string; taskId: string };

export type FocusRecord = {
  intervalId: string;
  workspaceId: string;
  taskId?: string;
  durationMs: number;
  completedAt: number;
};

export type Transition = {
  state: TimerState;
  /**
   * Set by the transition that completes a focus session, and again if the
   * completed session gets its task afterwards. The interval ID stays the same.
   */
  credit: FocusRecord | null;
};

export const FOCUS_PER_LONG_BREAK = 4;

export function createIdleTimer(focusCounts: Record<string, number> = {}): TimerState {
  return { status: "idle", focusCounts };
}

export function focusCount({ focusCounts }: TimerState, workspaceId: string): number {
  return focusCounts[workspaceId] ?? 0;
}

export function addFocus(focusCounts: Record<string, number>, workspaceId: string): Record<string, number> {
  return {
    ...focusCounts,
    [workspaceId]: (focusCounts[workspaceId] ?? 0) + 1,
  };
}

/** Expiry is settled first, then the command applies to the result. */
export function transition(state: TimerState, command: TimerCommand, now: number): Transition {
  const settled = settleExpiry(state, now);
  const next = apply(settled.state, command, now);
  const named = command.type === "set-task" && next !== settled.state && next.status === "completed";

  return {
    state: next,
    credit: named
      ? toCredit(next.interval, next.completedAt)
      : settled.credit,
  };
}

export function remainingMs(state: TimerState, now: number): number {
  switch (state.status) {
    case "running":
      // The upper bound matters only when the system clock was set back.
      return Math.min(state.interval.durationMs, Math.max(0, state.deadline - now));
    case "paused":
      return state.remainingMs;
    default:
      return 0;
  }
}

export function displayedSeconds(ms: number): number {
  return Math.ceil(ms / 1000);
}

/** The break offered after the latest completed focus session. */
export function nextBreakKind(completedFocusCount: number): "short-break" | "long-break" {
  return completedFocusCount > 0 && completedFocusCount % FOCUS_PER_LONG_BREAK === 0
    ? "long-break"
    : "short-break";
}

function settleExpiry(state: TimerState, now: number): Transition {
  if (state.status !== "running" || now < state.deadline) {
    return { state, credit: null };
  }

  const { interval, deadline } = state;
  const isFocus = interval.kind === "focus";

  return {
    state: {
      status: "completed",
      interval,
      completedAt: deadline,
      focusCounts: isFocus
        ? addFocus(state.focusCounts, interval.workspaceId)
        : state.focusCounts,
    },
    credit: isFocus
      ? toCredit(interval, deadline)
      : null,
  };
}

function toCredit({ id, workspaceId, taskId, durationMs }: Interval, completedAt: number): FocusRecord {
  return {
    intervalId: id,
    workspaceId,
    ...(taskId !== undefined && { taskId }),
    durationMs,
    completedAt,
  };
}

/** Returns the same object when the command does not fit the state. */
function apply(state: TimerState, command: TimerCommand, now: number): TimerState {
  const { focusCounts } = state;

  if (command.type === "reconcile") {
    return state;
  }

  if (command.type === "start-focus") {
    const canStart = state.status === "idle"
      || (state.status === "completed" && state.interval.kind !== "focus");

    if (!canStart) {
      return state;
    }

    const { id, durationMs, workspaceId, taskId } = command;

    return start({
      id,
      kind: "focus",
      durationMs,
      workspaceId,
      ...(taskId !== undefined && { taskId }),
      startedAt: now,
    }, focusCounts);
  }

  if (state.status === "idle" || state.interval.id !== command.intervalId) {
    return state;
  }

  const { interval } = state;

  switch (command.type) {
    case "pause":
      return state.status === "running"
        ? {
            status: "paused",
            interval,
            remainingMs: remainingMs(state, now),
            focusCounts,
          }
        : state;

    case "resume":
      return state.status === "paused"
        ? {
            status: "running",
            interval,
            deadline: now + state.remainingMs,
            focusCounts,
          }
        : state;

    case "reset":
      return state.status === "completed"
        ? state
        : createIdleTimer(focusCounts);

    case "set-task":
      return interval.kind === "focus" && interval.taskId === undefined
        ? {
            ...state,
            interval: { ...interval, taskId: command.taskId },
          }
        : state;

    case "skip-break":
      return state.status === "completed" && interval.kind === "focus"
        ? createIdleTimer(focusCounts)
        : state;

    case "start-break": {
      if (state.status !== "completed" || interval.kind !== "focus") {
        return state;
      }

      const kind = nextBreakKind(focusCount(state, interval.workspaceId));

      return start({
        id: command.id,
        kind,
        durationMs: kind === "long-break"
          ? command.longBreakMs
          : command.shortBreakMs,
        workspaceId: interval.workspaceId,
        startedAt: now,
      }, focusCounts);
    }
  }
}

function start(interval: Interval, focusCounts: Record<string, number>): TimerState {
  return {
    status: "running",
    interval,
    deadline: interval.startedAt + interval.durationMs,
    focusCounts,
  };
}
