import { describe, expect, it } from "vitest";

import { audibleSounds, chooseMix, DEFAULT_SOUNDS, deleteMix, isSoundSettings, saveMix, setLevel, toGain } from "./mix";

const evening = saveMix(setLevel(DEFAULT_SOUNDS, "wind", 15), "  Rainy evening ");

describe("mixes", () => {
  it("saves the current levels under a trimmed name and selects the mix", () => {
    expect(evening.mixes).toEqual([
      {
        name: "Rainy evening",
        levels: { rain: 50, fireplace: 0, wind: 15 },
      },
    ]);
    expect(evening.mix).toBe("Rainy evening");
  });

  it("is no longer selected once a level changes, and comes back when chosen", () => {
    const changed = setLevel(evening, "rain", 5);

    expect(changed.mix).toBeNull();
    expect(changed.mixes).toEqual(evening.mixes);
    expect(chooseMix(changed, "Rainy evening")).toEqual(evening);
  });

  it("replaces a mix with the same name in another case, in its place", () => {
    const two = saveMix(evening, "Fire");
    const replaced = saveMix(setLevel(two, "rain", 5), "rainy EVENING");

    expect(replaced.mixes.map(mix => mix.name)).toEqual(["rainy EVENING", "Fire"]);
    expect(replaced.mixes[0].levels.rain).toBe(5);
  });

  it("ignores an empty name and an unknown mix", () => {
    expect(saveMix(evening, "   ")).toBe(evening);
    expect(chooseMix(evening, "Gone")).toBe(evening);
  });

  it("keeps the levels when the selected mix is deleted", () => {
    expect(deleteMix(evening, "Rainy evening")).toEqual({
      ...evening,
      mixes: [],
      mix: null,
    });
  });
});

it("plays only known sounds that are not off", () => {
  expect(audibleSounds({ rain: 0, wind: 15, removed: 80 })).toEqual(["wind"]);
  expect([0, 50, 100].map(toGain)).toEqual([0, 0.25, 1]);
});

it("accepts saved settings and rejects damaged ones", () => {
  expect(isSoundSettings(evening)).toBe(true);

  for (const damaged of [
    { volume: 101 },
    { volume: 1.5 },
    {
      levels: { rain: "50" },
    },
    { levels: [] },
    {
      mixes: [
        { name: "", levels: {} },
      ],
    },
    {
      mixes: [
        { name: "A" },
      ],
    },
    { mix: 1 },
  ]) {
    expect(isSoundSettings({
      ...evening,
      ...damaged,
    })).toBe(false);
  }
});
