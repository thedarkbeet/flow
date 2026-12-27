import type { Place } from "./geometry";

const SAVED_WINDOWS = [
  "timer",
  "tasks",
  "notes",
  "scene",
  "sounds",
] as const;

/** Windows that a workspace remembers. */
export type SavedWindow = typeof SAVED_WINDOWS[number];

/** The list of workspaces belongs to none of them. */
export type WindowName = SavedWindow | "workspaces";

export type ToolName = Exclude<WindowName, "timer">;

type Layout<Name extends string> = {
  /** From back to front. The timer is hidden if it is not here. */
  open: Name[];
  /** A window without a place stands where it usually does. */
  places: Partial<Record<Name, Place>>;
  timerCollapsed: boolean;
};

/** The windows on the page. */
export type WindowLayout = Layout<WindowName>;

/** The windows as a workspace remembers them. */
export type Panels = Layout<SavedWindow>;

export const DEFAULT_PANELS: Panels = {
  open: ["timer"],
  places: {},
  timerCollapsed: false,
};

const MAX_DISTANCE = 100_000;

/** Opens a window in front, or brings an open one there. */
export function openWindow(layout: WindowLayout, name: WindowName): WindowLayout {
  return layout.open.at(-1) === name
    ? layout
    : {
        ...layout,
        open: [
          ...layout.open.filter(other => other !== name),
          name,
        ],
      };
}

/** Brings a window to the front if it is open. */
export function raiseWindow(layout: WindowLayout, name: WindowName): WindowLayout {
  return layout.open.includes(name)
    ? openWindow(layout, name)
    : layout;
}

export function closeWindow(layout: WindowLayout, name: WindowName): WindowLayout {
  return forgetFound({
    ...layout,
    open: layout.open.filter(other => other !== name),
  }, name);
}

/** Leaves only the timer. */
export function closeTools(layout: WindowLayout): WindowLayout {
  return layout.open.filter(isTool).reduce(closeWindow, layout);
}

/** Where windows do not move, one tool is open at a time. */
export function openOnly(layout: WindowLayout, name: WindowName): WindowLayout {
  return openWindow(closeTools(layout), name);
}

/** Without a place the window returns to the usual one. */
export function placeWindow(layout: WindowLayout, name: WindowName, place: Place | null): WindowLayout {
  const { [name]: _, ...places } = layout.places;

  return {
    ...layout,
    places: place
      ? { ...places, [name]: place }
      : places,
  };
}

/** A place that Flow found belongs to the windows that were open then. */
export function forgetFound(layout: WindowLayout, name: WindowName): WindowLayout {
  return layout.places[name]?.chosen === false
    ? placeWindow(layout, name, null)
    : layout;
}

export function isTool(name: WindowName): name is ToolName {
  return name !== "timer";
}

/** What a workspace remembers of the page. */
export function toPanels({ open, places, timerCollapsed }: WindowLayout): Panels {
  return {
    open: [
      ...new Set(open.filter(isSavedWindow)),
    ],
    places: copyPlaces(places),
    timerCollapsed,
  };
}

/** Until version 7 of the settings one tool was open, and nothing moved. */
export function migratePanels(value: unknown): unknown {
  if (!isRecord(value) || typeof value.timerHidden !== "boolean") {
    return null;
  }

  return {
    open: [
      ...value.timerHidden
        ? []
        : ["timer"],
      ...value.tool === null
        ? []
        : [value.tool],
    ],
    places: {},
    timerCollapsed: value.timerCollapsed,
  };
}

export function isPanels(value: unknown): value is Panels {
  return isRecord(value)
    && Array.isArray(value.open)
    && value.open.every(isSavedWindow)
    && new Set(value.open).size === value.open.length
    && isRecord(value.places)
    && !Array.isArray(value.places)
    && Object.entries(value.places).every(([name, place]) => isSavedWindow(name) && isPlace(place))
    && typeof value.timerCollapsed === "boolean";
}

function copyPlaces(places: Partial<Record<WindowName, Place>>): Panels["places"] {
  const copy: Panels["places"] = {};

  for (const name of SAVED_WINDOWS) {
    const place = places[name];

    if (place) {
      const { x, y, fromRight, fromBottom, chosen } = place;

      copy[name] = {
        x,
        y,
        fromRight,
        fromBottom,
        chosen,
      };
    }
  }

  return copy;
}

function isSavedWindow(value: unknown): value is SavedWindow {
  return SAVED_WINDOWS.includes(value as SavedWindow);
}

function isPlace(value: unknown): value is Place {
  return isRecord(value)
    && isDistance(value.x)
    && isDistance(value.y)
    && typeof value.fromRight === "boolean"
    && typeof value.fromBottom === "boolean"
    && typeof value.chosen === "boolean";
}

function isDistance(value: unknown): boolean {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MAX_DISTANCE;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
