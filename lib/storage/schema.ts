import type { Note } from "@/lib/notes/notes";
import type { Task } from "@/lib/tasks/tasks";
import type { FocusRecord, Interval, TimerState } from "@/lib/timer/timer";
import type { Settings } from "@/lib/workspaces/settings";

import { isMixes } from "@/lib/audio/mix";
import { isMusicSettings } from "@/lib/music/music";
import { isNote } from "@/lib/notes/notes";
import { isTask } from "@/lib/tasks/tasks";
import { migratePanels, toPanels } from "@/lib/windows/windows";
import { DEFAULT_SETTINGS } from "@/lib/workspaces/settings";
import { DEFAULT_WORKSPACE_ID } from "@/lib/workspaces/workspace-id";
import { DEFAULT_WORKSPACE_SETTINGS, HOME, isWorkspace } from "@/lib/workspaces/workspaces";

/** Version of completed sessions, tasks and notes. */
export const SCHEMA_VERSION = 1;

/** Version 2 counts focus sessions for each workspace. */
export const TIMER_VERSION = 2;

/**
 * Version 2 added the scene and the weather, version 3 the sounds, version 4
 * the task in the timer, version 5 workspaces, version 6 music and version 7
 * several open windows with their places.
 */
export const SETTINGS_VERSION = 7;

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
  const { workspaceId, notify, volume, mixes, music, workspaces } = migrateSettings(value);

  if (
    typeof notify !== "boolean"
    || !Number.isInteger(volume)
    || (volume as number) < 0
    || (volume as number) > 100
    || !isMixes(mixes)
    || !isMusicSettings(music)
    || !Array.isArray(workspaces)
    || !workspaces.every(isWorkspace)
    || new Set(workspaces.map(({ id }) => id)).size < workspaces.length
    || !workspaces.some(({ id }) => id === workspaceId)
  ) {
    throw new UnreadableDataError("Invalid settings");
  }

  return {
    workspaceId: workspaceId as string,
    notify,
    volume: volume as number,
    mixes,
    music: {
      volume: music.volume,
      links: music.links.map(({ id, kind, address, name }) => ({
        id,
        kind,
        address,
        name,
      })),
    },
    workspaces: workspaces.map(workspace => ({
      id: workspace.id,
      name: workspace.name,
      durations: {
        focus: workspace.durations.focus,
        shortBreak: workspace.durations.shortBreak,
        longBreak: workspace.durations.longBreak,
      },
      intention: workspace.intention,
      taskId: workspace.taskId,
      scene: workspace.scene,
      weather: { kind: workspace.weather.kind, intensity: workspace.weather.intensity },
      levels: workspace.levels,
      mix: workspace.mix,
      musicId: workspace.musicId,
      panels: toPanels(workspace.panels),
    })),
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
  if (isRecord(value) && (value.schemaVersion === 5 || value.schemaVersion === 6)) {
    const beforeMusic = value.schemaVersion === 5;

    return {
      ...value,
      music: beforeMusic
        ? DEFAULT_SETTINGS.music
        : value.music,
      workspaces: Array.isArray(value.workspaces)
        ? value.workspaces.map(workspace => isRecord(workspace)
            ? {
                ...workspace,
                musicId: beforeMusic
                  ? DEFAULT_WORKSPACE_SETTINGS.musicId
                  : workspace.musicId,
                panels: migratePanels(workspace.panels),
              }
            : workspace)
        : value.workspaces,
    };
  }

  if (!isRecord(value) || ![1, 2, 3, 4].includes(value.schemaVersion as number)) {
    return asRecord(value, SETTINGS_VERSION);
  }

  // Until version 5 there was one workspace, and older versions lack its newer parts.
  const { scene, weather, taskId, levels, mix, musicId, panels } = DEFAULT_WORKSPACE_SETTINGS;
  const version = value.schemaVersion as number;
  const sounds = version < 3
    ? {
        volume: DEFAULT_SETTINGS.volume,
        mixes: DEFAULT_SETTINGS.mixes,
        levels,
        mix,
      }
    : value.sounds;

  if (!isRecord(sounds)) {
    throw new UnreadableDataError("Invalid sounds");
  }

  return {
    workspaceId: DEFAULT_WORKSPACE_ID,
    notify: value.notify,
    volume: sounds.volume,
    mixes: sounds.mixes,
    music: DEFAULT_SETTINGS.music,
    workspaces: [
      {
        id: DEFAULT_WORKSPACE_ID,
        name: HOME.name,
        durations: value.durations,
        intention: value.intention,
        taskId: version < 4
          ? taskId
          : value.taskId,
        scene: version < 2
          ? scene
          : value.scene,
        weather: version < 2
          ? weather
          : value.weather,
        levels: sounds.levels,
        mix: sounds.mix,
        musicId,
        panels,
      },
    ],
  };
}

export function parseTimer(value: unknown): StoredTimer {
  const { revision, state } = isRecord(value) && value.schemaVersion === 1
    ? {
        ...value,
        state: migrateTimer(value.state),
      }
    : asRecord(value, TIMER_VERSION);

  if (!isCount(revision) || !isTimerState(state)) {
    throw new UnreadableDataError("Invalid timer");
  }

  return { schemaVersion: TIMER_VERSION, revision, state };
}

/** The only count was that of the only workspace. */
function migrateTimer(state: unknown): unknown {
  if (!isRecord(state)) {
    return state;
  }

  const { completedFocusCount, ...others } = state;

  return {
    ...others,
    focusCounts: { [DEFAULT_WORKSPACE_ID]: completedFocusCount },
  };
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
  if (!isRecord(value) || !isFocusCounts(value.focusCounts)) {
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

export function isFocusCounts(value: unknown): value is Record<string, number> {
  return isRecord(value) && !Array.isArray(value) && Object.values(value).every(isCount);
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
