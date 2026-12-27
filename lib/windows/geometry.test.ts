import { describe, expect, it } from "vitest";

import type { Box } from "./geometry";

import { EDGE, findFree, fit, overlaps, toPlace, toPoint } from "./geometry";

const screen = { width: 1440, height: 900 };
const dock: Box = {
  x: 48,
  y: 794,
  width: 700,
  height: 58,
};
const timer: Box = {
  x: 48,
  y: 48,
  width: 416,
  height: 324,
};
const notes: Box = {
  x: 952,
  y: 306,
  width: 440,
  height: 546,
};
const sounds: Box = {
  x: 952,
  y: 514,
  width: 440,
  height: 338,
};

describe("a place", () => {
  it("is measured from the nearest edges and stays in its corner", () => {
    const place = toPlace(notes, screen, true);

    expect(place).toEqual({
      x: 48,
      y: 48,
      fromRight: true,
      fromBottom: true,
      chosen: true,
    });
    expect(toPoint(place, notes, { width: 1920, height: 1080 })).toEqual({ x: 1432, y: 486 });
    expect(toPoint(toPlace(timer, screen, true), timer, { width: 1920, height: 1080 })).toEqual({ x: 48, y: 48 });
  });

  it("holds whole numbers", () => {
    expect(toPlace({ ...timer, x: 20.4, y: 30.6 }, screen, false)).toMatchObject({ x: 20, y: 31, chosen: false });
  });
});

describe("fit", () => {
  it("leaves a window that fits where it is", () => {
    expect(fit(notes, screen, [dock])).toEqual({ x: 952, y: 306 });
  });

  it.each([
    [
      { x: -500, y: -500 },
      { x: EDGE, y: EDGE },
    ],
    [
      { x: 5000, y: 5000 },
      { x: 1440 - EDGE - 416, y: 900 - EDGE - 324 },
    ],
  ])("keeps a window inside the screen", (point, expected) => {
    expect(fit({
      ...timer,
      ...point,
    }, screen, [dock])).toEqual(expected);
  });

  it("moves a window off the dock by the shortest way", () => {
    expect(fit({ ...timer, x: 100, y: 500 }, screen, [dock])).toEqual({ x: 100, y: 794 - EDGE - 324 });
    expect(fit({ ...timer, x: 700, y: 560 }, screen, [dock])).toEqual({ x: 748 + EDGE, y: 560 });
  });

  it("moves a window off a notice too", () => {
    const notice = {
      x: 952,
      y: 690,
      width: 440,
      height: 162,
    };
    const point = fit({ ...timer, x: 976, y: 528 }, screen, [dock, notice]);

    expect([dock, notice].some(other => overlaps({
      ...timer,
      ...point,
    }, other, EDGE))).toBe(false);
  });

  it("shows the title of a window that is larger than the screen", () => {
    expect(fit({ ...timer, y: 100, height: 2000 }, screen, [dock])).toEqual({ x: 48, y: EDGE });
  });
});

describe("a window that opens", () => {
  it("takes its usual place if it is free", () => {
    expect(findFree(sounds, screen, [timer], [dock])).toEqual({ x: 952, y: 514 });
  });

  it("stands beside the window that took its place, above the dock", () => {
    expect(findFree(sounds, screen, [timer, notes], [dock])).toEqual({ x: 488, y: 440 });
  });

  it("lies over the others if nothing is free", () => {
    const board = {
      x: 488,
      y: 48,
      width: 904,
      height: 730,
    };
    const lower = { ...timer, y: 396, height: 382 };

    expect(findFree(sounds, screen, [timer, lower, board, sounds], [dock])).toEqual({ x: 920, y: 482 });
    expect(findFree(sounds, screen, [
      timer,
      lower,
      board,
      sounds,
      { ...sounds, x: 920, y: 482 },
    ], [dock])).toEqual({ x: 888, y: 450 });

    // A lower window in the same corner stays in sight.
    const low = { ...sounds, y: 552, height: 300 };

    expect(findFree(sounds, screen, [timer, lower, board, low], [dock])).toEqual({ x: 920, y: 482 });
  });
});
