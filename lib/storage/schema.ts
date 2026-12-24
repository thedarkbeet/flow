import type { Durations } from "@/lib/timer/durations";
import type { FocusRecord, Interval, TimerState } from "@/lib/timer/timer";

import { DEFAULT_DURATIONS, isDuration } from "@/lib/timer/durations";

export const SCHEMA_VERSION = 1;

export const MAX_INTENTION_LENGTH = 200;

export type Settings = {
  durations: Durations;
  intention: string;
  notify: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  durations: DEFAULT_DURATIONS,
  intention: "",
  notify: false,
};

export type StoredSettings = Settings & { schemaVersion: number };

export type StoredTimer = {
  schemaVersion: number;
  /** Grows with every change, so a tab can tell whether its copy is current. */
  revision: number;
  state: TimerState;
};

export type StoredCompletion = FocusRecord & { schemaVersion: number };

/** The data exists but this version of Flow does not understand it. */
export class UnreadableDataError extends Error {}

export function parseSettings(value: unknown): Settings {
  const record = asCurrentRecord(value);
  const { durations, intention, notify } = record;

  if (
    !isRecord(durations)
    || !isDuration("focus", durations.focus)
    || !isDuration("shortBreak", durations.shortBreak)
    || !isDuration("longBreak", durations.longBreak)
    || typeof intention !== "string"
    || intention.length > MAX_INTENTION_LENGTH
    || typeof notify !== "boolean"
  ) {
    throw new UnreadableDataError("Invalid settings");
  }

  return {
    durations: {
      focus: durations.focus,
      shortBreak: durations.shortBreak,
      longBreak: durations.longBreak,
    },
    intention,
    notify,
  };
}

export function parseTimer(value: unknown): StoredTimer {
  const { revision, state } = asCurrentRecord(value);

  if (!isCount(revision) || !isTimerState(state)) {
    throw new UnreadableDataError("Invalid timer");
  }

  return { schemaVersion: SCHEMA_VERSION, revision, state };
}

function isTimerState(value: unknown): value is TimerState {
  if (!isRecord(value) || !isCount(value.completedFocusCount)) {
    return false;
  }

  if (value.status === "idle") {
    return true;
  }

  if (!isInterval(value.interval)) {
    return false;
  }

  switch (value.status) {
    case "running":
      return isCount(value.deadline);
    case "paused":
      return isCount(value.remainingMs) && value.remainingMs <= value.interval.durationMs;
    case "completed":
      return isCount(value.completedAt);
    default:
      return false;
  }
}

function isInterval(value: unknown): value is Interval {
  return isRecord(value)
    && typeof value.id === "string"
    && value.id !== ""
    && (value.kind === "focus" || value.kind === "short-break" || value.kind === "long-break")
    && isCount(value.durationMs)
    && value.durationMs > 0
    && typeof value.workspaceId === "string"
    && (value.taskId === undefined || typeof value.taskId === "string")
    && isCount(value.startedAt);
}

function asCurrentRecord(value: unknown): Record<string, unknown> {
  if (!isRecord(value) || value.schemaVersion !== SCHEMA_VERSION) {
    throw new UnreadableDataError("Unknown schema version");
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
