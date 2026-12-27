import type { Levels } from "@/lib/audio/mix";
import type { Weather } from "@/lib/scenes/weather";
import type { Durations } from "@/lib/timer/durations";

import { DEFAULT_SOUNDS, isLevels } from "@/lib/audio/mix";
import { DEFAULT_SCENE_ID } from "@/lib/scenes/catalog";
import { DEFAULT_WEATHER, isWeather } from "@/lib/scenes/weather";
import { MAX_TITLE_LENGTH } from "@/lib/tasks/tasks";
import { DEFAULT_DURATIONS, isDuration } from "@/lib/timer/durations";

import { DEFAULT_WORKSPACE_ID } from "./workspace-id";

export const MAX_WORKSPACE_NAME_LENGTH = 40;

const MAX_SCENE_ID_LENGTH = 64;

const PANEL_TOOLS = ["tasks", "notes", "scene", "sounds"] as const;

/** Tools that a workspace remembers as open. */
export type PanelTool = typeof PANEL_TOOLS[number];

export type Panels = {
  tool: PanelTool | null;
  timerHidden: boolean;
  timerCollapsed: boolean;
};

export type WorkspaceSettings = {
  durations: Durations;
  /** Text in the timer that is not a task yet. It becomes one on Start. */
  intention: string;
  /** The task in the timer. It may be done, archived or deleted by now. */
  taskId: string | null;
  /** May name a scene that has left the catalog. See findScene. */
  scene: string;
  weather: Weather;
  levels: Levels;
  /** Name of the saved mix that the levels come from. The mix may have changed since. */
  mix: string | null;
  /** The chosen music link. It may have been removed since. */
  musicId: string | null;
  panels: Panels;
};

export type Workspace = WorkspaceSettings & {
  id: string;
  /** Unique, ignoring case. */
  name: string;
};

export type WorkspaceCommand
  = | { type: "create"; id: string; name: string; settings: Partial<WorkspaceSettings> }
    | { type: "rename"; id: string; name: string }
    | { type: "delete"; id: string };

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  durations: DEFAULT_DURATIONS,
  intention: "",
  taskId: null,
  scene: DEFAULT_SCENE_ID,
  weather: DEFAULT_WEATHER,
  levels: DEFAULT_SOUNDS.levels,
  mix: null,
  musicId: null,
  panels: { tool: null, timerHidden: false, timerCollapsed: false },
};

export const HOME: Workspace = {
  id: DEFAULT_WORKSPACE_ID,
  name: "Home",
  ...DEFAULT_WORKSPACE_SETTINGS,
};

/** Starting points for a new workspace. Everything can be changed later. */
export const EXAMPLES: readonly { name: string; detail: string; settings: Partial<WorkspaceSettings> }[] = [
  {
    name: "Blank",
    detail: "25 min, Winter Bus Stop",
    settings: {},
  },
  {
    name: "Coding",
    detail: "50 min, Winter Bus Stop, snow, wind",
    settings: {
      durations: minutes(50, 10, 20),
      scene: "winter-bus-stop",
      weather: { kind: "snow", intensity: 35 },
      levels: { rain: 0, fireplace: 0, wind: 40 },
    },
  },
  {
    name: "Study",
    detail: "45 min, Evening lake, rain",
    settings: {
      durations: minutes(45, 10, 20),
      scene: "evening-lake",
      weather: { kind: "rain", intensity: 35 },
      levels: { rain: 50, fireplace: 0, wind: 0 },
    },
  },
  {
    name: "Reading",
    detail: "30 min, Snowy valley, snow, fireplace",
    settings: {
      durations: minutes(30, 5, 15),
      scene: "snowy-valley",
      weather: { kind: "snow", intensity: 35 },
      levels: { rain: 0, fireplace: 60, wind: 0 },
    },
  },
];

function minutes(focus: number, shortBreak: number, longBreak: number): Durations {
  return {
    focus: focus * 60_000,
    shortBreak: shortBreak * 60_000,
    longBreak: longBreak * 60_000,
  };
}

/** A name is one line. */
export function normalizeName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, MAX_WORKSPACE_NAME_LENGTH).trim();
}

/** Another workspace that already has this name. */
export function findName(workspaces: Workspace[], name: string, exceptId?: string): Workspace | undefined {
  const key = normalizeName(name).toLowerCase();

  return workspaces.find(workspace => workspace.id !== exceptId && workspace.name.toLowerCase() === key);
}

/** The name itself, or with a number if it is taken. The ending always fits. */
export function freeName(workspaces: Workspace[], name: string, ending = ""): string {
  for (let number = 1; ; number += 1) {
    const tail = number === 1
      ? ending
      : `${ending} ${number}`;
    const free = `${name.slice(0, MAX_WORKSPACE_NAME_LENGTH - tail.length).trimEnd()}${tail}`;

    if (!findName(workspaces, free)) {
      return free;
    }
  }
}

/** Everything that a copy takes over. The task in the timer stays with the original. */
export function copySettings({ durations, scene, weather, levels, mix, musicId, panels }: Workspace): Partial<WorkspaceSettings> {
  return {
    durations,
    scene,
    weather,
    levels,
    mix,
    musicId,
    panels,
  };
}

export function isWorkspace(value: unknown): value is Workspace {
  return isRecord(value)
    && typeof value.id === "string"
    && value.id !== ""
    && value.id.length <= 64
    && typeof value.name === "string"
    && value.name.trim() !== ""
    && value.name.length <= MAX_WORKSPACE_NAME_LENGTH
    && isRecord(value.durations)
    && isDuration("focus", value.durations.focus)
    && isDuration("shortBreak", value.durations.shortBreak)
    && isDuration("longBreak", value.durations.longBreak)
    && typeof value.intention === "string"
    && value.intention.length <= MAX_TITLE_LENGTH
    && (value.taskId === null || typeof value.taskId === "string")
    && typeof value.scene === "string"
    && value.scene.length <= MAX_SCENE_ID_LENGTH
    && isWeather(value.weather)
    && isLevels(value.levels)
    && (value.mix === null || typeof value.mix === "string")
    && (value.musicId === null || typeof value.musicId === "string")
    && isPanels(value.panels);
}

function isPanels(value: unknown): value is Panels {
  return isRecord(value)
    && (value.tool === null || PANEL_TOOLS.includes(value.tool as PanelTool))
    && typeof value.timerHidden === "boolean"
    && typeof value.timerCollapsed === "boolean";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
