import { describe, expect, it } from "vitest";

import type { TimerState } from "./timer";

import { cyclePosition, describeCompletion, describeTime, describeTitle, describeTransition } from "./describe";
import { createIdleTimer } from "./timer";

const interval = {
  id: "a",
  kind: "focus",
  durationMs: 1_500_000,
  workspaceId: "default",
  startedAt: 0,
} as const;
const shortBreak = { ...interval, id: "b", kind: "short-break" } as const;

const running: TimerState = {
  status: "running",
  interval,
  deadline: 1_500_000,
  focusCounts: { default: 1 },
};
const paused: TimerState = {
  status: "paused",
  interval,
  remainingMs: 727_000,
  focusCounts: { default: 1 },
};
const onBreak: TimerState = { ...running, interval: shortBreak };

function completed(count: number, kind: "focus" | "break" = "focus") {
  return {
    status: "completed",
    interval: kind === "focus"
      ? interval
      : shortBreak,
    completedAt: 0,
    focusCounts: { default: count },
  } as const;
}

it("names the time for screen readers", () => {
  expect(describeTime(createIdleTimer(), 1500)).toBe("25 minutes, not started");
  expect(describeTime(running, 1104)).toBe("18 minutes 24 seconds remaining");
  expect(describeTime(paused, 727)).toBe("Paused, 12 minutes 7 seconds remaining");
  expect(describeTime(onBreak, 252)).toBe("Short break, 4 minutes 12 seconds remaining");
});

it("describes completion", () => {
  expect(describeCompletion(completed(1), true).detail).toBe("25 minutes of focus, saved.");
  expect(describeCompletion(completed(1), false).detail).toBe("25 minutes of focus.");
  expect(describeCompletion(completed(4), true).detail).toBe("Four sessions. Time for a longer break.");
  expect(describeCompletion(completed(1, "break"), true).title).toBe("Break is over");
});

it("announces transitions without running time", () => {
  expect(describeTransition(createIdleTimer(), true)).toBe("");
  expect(describeTransition(running, true)).toBe("Focus running");
  expect(describeTransition(paused, true)).toBe("Paused, 12 minutes 7 seconds remaining");
  expect(describeTransition(completed(1), false)).toBe("Session done. 25 minutes of focus.");
});

it("builds the tab title", () => {
  expect(describeTitle(createIdleTimer(), 0)).toBeNull();
  expect(describeTitle(running, 1104)).toBe("18:24");
  expect(describeTitle(paused, 727)).toBe("12:07 Paused");
  expect(describeTitle(onBreak, 252)).toBe("04:12 Short break");
  expect(describeTitle(completed(1), 0)).toBe("Session done");
});

describe("cyclePosition", () => {
  it.each([
    [
      "the first session",
      createIdleTimer(),
      0,
    ],
    ["a second session", running, 1],
    [
      "a finished second session",
      completed(2),
      2,
    ],
    [
      "a finished fourth session",
      completed(4),
      4,
    ],
    [
      "the end of a long break",
      completed(4, "break"),
      0,
    ],
    [
      "a finished fifth session",
      completed(5),
      1,
    ],
  ])("counts %s", (_, timer, done) => {
    expect(cyclePosition(timer, "default")).toEqual({ done, total: 4 });
  });
});
