import type { TimerState } from "./timer";

import { formatClock, formatWords } from "./format";
import { FOCUS_PER_LONG_BREAK, focusCount, nextBreakKind } from "./timer";

export const INTERVAL_NAMES = {
  "focus": "Focus",
  "short-break": "Short break",
  "long-break": "Long break",
} as const;

/** Accessible name of the digits. */
export function describeTime(timer: TimerState, seconds: number): string {
  const time = formatWords(seconds);

  if (timer.status === "idle") {
    return `${time}, not started`;
  }

  return [
    timer.status === "paused" && "Paused",
    timer.status !== "completed" && timer.interval.kind !== "focus" && INTERVAL_NAMES[timer.interval.kind],
    `${time} remaining`,
  ].filter(Boolean).join(", ");
}

/** Message that replaces the digits once an interval is over. */
export function describeCompletion(timer: TimerState & { status: "completed" }, saved: boolean) {
  if (timer.interval.kind !== "focus") {
    return { title: "Break is over", detail: "Start when you are ready." };
  }

  return {
    title: "Session done",
    detail: nextBreakKind(focusCount(timer, timer.interval.workspaceId)) === "long-break"
      ? "Four sessions. Time for a longer break."
      : `${formatWords(timer.interval.durationMs / 1000)} of focus${saved ? ", saved" : ""}.`,
  };
}

/** Spoken when the state changes. It never contains running time. */
export function describeTransition(timer: TimerState, saved: boolean): string {
  switch (timer.status) {
    case "idle":
      return "";
    case "running":
      return `${INTERVAL_NAMES[timer.interval.kind]} running`;
    case "paused":
      return `Paused, ${formatWords(Math.ceil(timer.remainingMs / 1000))} remaining`;
    case "completed": {
      const { title, detail } = describeCompletion(timer, saved);

      return `${title}. ${detail}`;
    }
  }
}

/** Tab title. It leaves out the intention, which is private. */
export function describeTitle(timer: TimerState, seconds: number): string | null {
  if (timer.status === "idle") {
    return null;
  }

  if (timer.status === "completed") {
    return describeCompletion(timer, false).title;
  }

  const time = formatClock(seconds);

  if (timer.status === "paused") {
    return `${time} Paused`;
  }

  return timer.interval.kind === "focus"
    ? time
    : `${time} ${INTERVAL_NAMES[timer.interval.kind]}`;
}

/** Position of a workspace in the cycle of focus sessions that ends with a long break. */
export function cyclePosition(timer: TimerState, workspaceId: string) {
  const count = focusCount(timer, workspaceId);
  const justFinished = timer.status === "completed" && timer.interval.kind === "focus";
  const done = justFinished
    ? (count - 1) % FOCUS_PER_LONG_BREAK + 1
    : count % FOCUS_PER_LONG_BREAK;

  return { done, total: FOCUS_PER_LONG_BREAK };
}
