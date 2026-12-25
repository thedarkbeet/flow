import type { SoundSettings } from "@/lib/audio/mix";
import type { Note } from "@/lib/notes/notes";
import type { Weather } from "@/lib/scenes/weather";
import type { Task } from "@/lib/tasks/tasks";
import type { Durations } from "@/lib/timer/durations";
import type { FocusRecord, Interval, TimerState } from "@/lib/timer/timer";

import { DEFAULT_SOUNDS, isSoundSettings } from "@/lib/audio/mix";
import { isNote } from "@/lib/notes/notes";
import { DEFAULT_SCENE_ID } from "@/lib/scenes/catalog";
import { DEFAULT_WEATHER, isWeather } from "@/lib/scenes/weather";
import { isTask, MAX_TITLE_LENGTH } from "@/lib/tasks/tasks";
import { DEFAULT_DURATIONS, isDuration } from "@/lib/timer/durations";

/** Version of the timer, completed sessions, tasks and notes. */
export const SCHEMA_VERSION = 1;

/** Version 2 added the scene and the weather, version 3 the sounds, version 4 the task in the timer. */
export const SETTINGS_VERSION = 4;

const MAX_SCENE_ID_LENGTH = 64;

export type Settings = {
  durations: Durations;
  /** Text in the timer that is not a task yet. It becomes one on Start. */
  intention: string;
  /** The task in the timer. It may be done, archived or deleted by now. */
  taskId: string | null;
  notify: boolean;
  /** May name a scene that has left the catalog. See findScene. */
  scene: string;
  weather: Weather;
  sounds: SoundSettings;
};

export const DEFAULT_SETTINGS: Settings = {
  durations: DEFAULT_DURATIONS,
  intention: "",
  taskId: null,
  notify: false,
  scene: DEFAULT_SCENE_ID,
  weather: DEFAULT_WEATHER,
  sounds: DEFAULT_SOUNDS,
};

export type StoredSettings = Settings & { schemaVersion: number };

export type StoredTimer = {
  schemaVersion: number;
  /** Grows with every change, so a tab can tell whether its copy is current. */
  revision: number;
  state: TimerState;
};

export type StoredCompletion = FocusRecord & { schemaVersion: number };
export type StoredTask = Task & { schemaVersion: number };
export type StoredNote = Note & { schemaVersion: number };

/** The data exists but this version of Flow does not understand it. */
export class UnreadableDataError extends Error {}

export function parseSettings(value: unknown): Settings {
  const { durations, intention, taskId, notify, scene, weather, sounds } = migrateSettings(value);

  if (
    !isRecord(durations)
    || !isDuration("focus", durations.focus)
    || !isDuration("shortBreak", durations.shortBreak)
    || !isDuration("longBreak", durations.longBreak)
    || typeof intention !== "string"
    || intention.length > MAX_TITLE_LENGTH
    || !(taskId === null || typeof taskId === "string")
    || typeof notify !== "boolean"
    || typeof scene !== "string"
    || scene.length > MAX_SCENE_ID_LENGTH
    || !isWeather(weather)
    || !isSoundSettings(sounds)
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
    taskId,
    notify,
    scene,
    weather: { kind: weather.kind, intensity: weather.intensity },
    sounds: {
      volume: sounds.volume,
      levels: sounds.levels,
      mixes: sounds.mixes,
      mix: sounds.mix,
    },
  };
}

/** Until version 4 the intention was only a text. It has to become a task. */
export function hasOldIntention(value: unknown): boolean {
  return isRecord(value)
    && Number(value.schemaVersion) < 4
    && typeof value.intention === "string"
    && value.intention.trim() !== "";
}

/** Brings older settings to the current version. The next save writes the result. */
function migrateSettings(value: unknown): Record<string, unknown> {
  const { scene, weather, sounds, taskId } = DEFAULT_SETTINGS;

  if (isRecord(value) && value.schemaVersion === 1) {
    return {
      ...value,
      scene,
      weather,
      sounds,
      taskId,
    };
  }

  if (isRecord(value) && value.schemaVersion === 2) {
    return { ...value, sounds, taskId };
  }

  if (isRecord(value) && value.schemaVersion === 3) {
    return { ...value, taskId };
  }

  return asRecord(value, SETTINGS_VERSION);
}

export function parseTimer(value: unknown): StoredTimer {
  const { revision, state } = asRecord(value, SCHEMA_VERSION);

  if (!isCount(revision) || !isTimerState(state)) {
    throw new UnreadableDataError("Invalid timer");
  }

  return { schemaVersion: SCHEMA_VERSION, revision, state };
}

export function parseTask(value: unknown): Task {
  const record = asRecord(value, SCHEMA_VERSION);

  if (!isTask(record)) {
    throw new UnreadableDataError("Invalid task");
  }

  const { id, workspaceId, title, column, order, createdAt, archivedAt } = record;

  return {
    id,
    workspaceId,
    title,
    column,
    order,
    createdAt,
    archivedAt,
  };
}

export function parseNote(value: unknown): Note {
  const record = asRecord(value, SCHEMA_VERSION);

  if (!isNote(record)) {
    throw new UnreadableDataError("Invalid note");
  }

  const { id, workspaceId, text, createdAt, updatedAt } = record;

  return {
    id,
    workspaceId,
    text,
    createdAt,
    updatedAt,
  };
}

export function parseCompletion(value: unknown): FocusRecord {
  const { intervalId, workspaceId, taskId, durationMs, completedAt } = asRecord(value, SCHEMA_VERSION);

  if (
    typeof intervalId !== "string"
    || intervalId === ""
    || typeof workspaceId !== "string"
    || !(taskId === undefined || typeof taskId === "string")
    || !isCount(durationMs)
    || durationMs === 0
    || !isCount(completedAt)
  ) {
    throw new UnreadableDataError("Invalid session");
  }

  return {
    intervalId,
    workspaceId,
    ...(taskId !== undefined && { taskId }),
    durationMs,
    completedAt,
  };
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

function asRecord(value: unknown, version: number): Record<string, unknown> {
  if (!isRecord(value) || value.schemaVersion !== version) {
    throw new UnreadableDataError("Unknown schema version");
  }

  return value;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
