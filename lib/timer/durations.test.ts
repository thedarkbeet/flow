import { describe, expect, it } from "vitest";

import { DEFAULT_DURATIONS, stepDuration } from "./durations";

const MINUTE = 60_000;

describe("stepDuration", () => {
  it("moves by the step of each setting", () => {
    expect(stepDuration("focus", DEFAULT_DURATIONS.focus, 1)).toBe(30 * MINUTE);
    expect(stepDuration("shortBreak", DEFAULT_DURATIONS.shortBreak, -1)).toBe(4 * MINUTE);
    expect(stepDuration("longBreak", DEFAULT_DURATIONS.longBreak, 1)).toBe(20 * MINUTE);
  });

  it("stops at the limits", () => {
    expect(stepDuration("focus", 5 * MINUTE, -1)).toBe(5 * MINUTE);
    expect(stepDuration("focus", 180 * MINUTE, 1)).toBe(180 * MINUTE);
    expect(stepDuration("shortBreak", MINUTE, -1)).toBe(MINUTE);
  });
});
