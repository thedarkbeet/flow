import { expect, it } from "vitest";

import type { Place } from "./geometry";
import type { WindowLayout } from "./windows";

import { closeTools, closeWindow, DEFAULT_PANELS, isPanels, migratePanels, openOnly, openWindow, placeWindow, raiseWindow, toPanels } from "./windows";

const place: Place = {
  x: 48,
  y: 48,
  fromRight: true,
  fromBottom: false,
  chosen: true,
};
const found: Place = { ...place, chosen: false };
const layout: WindowLayout = {
  open: ["timer", "notes", "sounds"],
  places: { notes: place, sounds: found },
  timerCollapsed: false,
};

it("opens windows in front and changes nothing if one is there", () => {
  expect(openWindow(layout, "tasks").open).toEqual(["timer", "notes", "sounds", "tasks"]);
  expect(openWindow(layout, "timer").open).toEqual(["notes", "sounds", "timer"]);
  expect(openWindow(layout, "sounds")).toBe(layout);
});

it("raises only a window that is open", () => {
  expect(raiseWindow(layout, "notes").open).toEqual(["timer", "sounds", "notes"]);
  expect(raiseWindow(layout, "scene")).toBe(layout);
});

it("keeps the place that a person chose and forgets one that was found", () => {
  const closed = closeWindow(closeWindow(layout, "notes"), "sounds");

  expect(closed).toEqual({
    ...layout,
    open: ["timer"],
    places: { notes: place },
  });
  expect(closeTools(layout)).toEqual(closed);
});

it("has one tool where windows do not move", () => {
  expect(openOnly(layout, "tasks").open).toEqual(["timer", "tasks"]);
  expect(openOnly({
    ...layout,
    open: ["notes"],
  }, "tasks").open).toEqual(["tasks"]);
});

it("returns a window to its usual place", () => {
  expect(placeWindow(layout, "notes", null).places).toEqual({ sounds: found });
});

it("does not remember the list of workspaces", () => {
  const panels = toPanels({
    ...layout,
    open: ["workspaces", "timer"],
    places: { workspaces: place },
  });

  expect(panels).toEqual({
    open: ["timer"],
    places: {},
    timerCollapsed: false,
  });
  expect(isPanels(panels)).toBe(true);
});

it("never remembers a window twice", () => {
  expect(toPanels({
    ...layout,
    open: ["timer", "timer", "notes"],
  }).open).toEqual(["timer", "notes"]);
});

it.each([
  [
    { tool: null, timerHidden: false, timerCollapsed: false },
    DEFAULT_PANELS,
  ],
  [
    { tool: "notes", timerHidden: false, timerCollapsed: true },
    {
      ...DEFAULT_PANELS,
      open: ["timer", "notes"],
      timerCollapsed: true,
    },
  ],
  [
    { tool: "sounds", timerHidden: true, timerCollapsed: false },
    {
      ...DEFAULT_PANELS,
      open: ["sounds"],
    },
  ],
])("reads %j from an older version", (old, panels) => {
  expect(migratePanels(old)).toEqual(panels);
  expect(isPanels(migratePanels(old))).toBe(true);
});

it.each([
  null,
  {
    ...DEFAULT_PANELS,
    open: ["timer", "timer"],
  },
  {
    ...DEFAULT_PANELS,
    open: ["workspaces"],
  },
  { ...DEFAULT_PANELS, places: [] },
  {
    ...DEFAULT_PANELS,
    places: {
      timer: { ...place, x: -1 },
    },
  },
  {
    ...DEFAULT_PANELS,
    places: {
      timer: { ...place, y: 1.5 },
    },
  },
  {
    ...DEFAULT_PANELS,
    places: { clock: place },
  },
  migratePanels(null),
  migratePanels({ tool: "clock", timerHidden: false, timerCollapsed: false }),
])("rejects %j", (value) => {
  expect(isPanels(value)).toBe(false);
});
