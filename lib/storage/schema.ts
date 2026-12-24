import type { SoundSettings } from "@/lib/audio/mix";
import type { Weather } from "@/lib/scenes/weather";
import type { Durations } from "@/lib/timer/durations";
import type { FocusRecord, Interval, TimerState } from "@/lib/timer/timer";

import { DEFAULT_SOUNDS, isSoundSettings } from "@/lib/audio/mix";
import { DEFAULT_SCENE_ID } from "@/lib/scenes/catalog";
import { DEFAULT_WEATHER, isWeather } from "@/lib/scenes/weather";
import { DEFAULT_DURATIONS, isDuration } from "@/lib/timer/durations";

/** Version of the timer and of completed sessions. */
export const SCHEMA_VERSION = 1;

/** Version 2 added the scene and the weather, version 3 the sounds. */
export const SETTINGS_VERSION = 3;

export const MAX_INTENTION_LENGTH = 200;

const MAX_SCENE_ID_LENGTH = 64;

export type Settings = {
  durations: Durations;
  intention: string;
  notify: boolean;
  /** May name a scene that has left the catalog. See findScene. */
  scene: string;
  weather: Weather;
  sounds: SoundSettings;
};

export const DEFAULT_SETTINGS: Settings = {
  durations: DEFAULT_DURATIONS,
  intention: "",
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

/** The data exists but this version of Flow does not understand it. */
export class UnreadableDataError extends Error {}

export function parseSettings(value: unknown): Settings {
  const { durations, intention, notify, scene, weather, sounds } = migrateSettings(value);

  if (
    !isRecord(durations)
    || !isDuration("focus", durations.focus)
    || !isDuration("shortBreak", durations.shortBreak)
    || !isDuration("longBreak", durations.longBreak)
    || typeof intention !== "string"
    || intention.length > MAX_INTENTION_LENGTH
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

/** Brings older settings to the current version. The next save writes the result. */
function migrateSettings(value: unknown): Record<string, unknown> {
  const { scene, weather, sounds } = DEFAULT_SETTINGS;

  if (isRecord(value) && value.schemaVersion === 1) {
    return { ...value, scene, weather, sounds };
  }

  if (isRecord(value) && value.schemaVersion === 2) {
    return { ...value, sounds };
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
