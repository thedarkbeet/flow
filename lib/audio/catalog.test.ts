import { statSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { SOUNDS } from "./catalog";

/** The files have a constant bit rate of 128 kbit/s. */
const BYTES_PER_SECOND = 16_000;

describe("sound catalog", () => {
  it("has a unique ID for every sound", () => {
    expect(new Set(SOUNDS.map(sound => sound.id)).size).toBe(SOUNDS.length);
  });

  it.each(SOUNDS)("$name matches its bundled file and records its rights", ({ file, rights }) => {
    expect(statSync(`public${file.src}`).size).toBe(file.bytes);
    expect(Math.abs(file.bytes / BYTES_PER_SECOND - file.seconds)).toBeLessThan(0.2);
    expect(rights.author && rights.license && rights.source && rights.changes).toBeTruthy();
  });

  it.each(SOUNDS)("$name continues past both ends of its loop", ({ file, loop }) => {
    expect(loop.start).toBeGreaterThanOrEqual(0.25);
    expect(loop.end).toBeLessThanOrEqual(file.seconds - 0.25);
    expect(loop.end - loop.start).toBeGreaterThan(20);
  });
});
