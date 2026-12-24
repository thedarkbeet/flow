import { describe, expect, it } from "vitest";

import { formatClock, formatWords } from "./format";

describe("formatClock", () => {
  it.each([
    [0, "00:00"],
    [1, "00:01"],
    [1500, "25:00"],
    [3599, "59:59"],
    [3600, "1:00:00"],
    [5400, "1:30:00"],
  ])("shows %i seconds as %s", (seconds, text) => {
    expect(formatClock(seconds)).toBe(text);
  });
});

describe("formatWords", () => {
  it.each([
    [0, "0 seconds"],
    [1, "1 second"],
    [1104, "18 minutes 24 seconds"],
    [3660, "1 hour 1 minute"],
    [5400, "1 hour 30 minutes"],
  ])("reads %i seconds as %s", (seconds, text) => {
    expect(formatWords(seconds)).toBe(text);
  });
});
