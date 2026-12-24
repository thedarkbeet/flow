import { describe, expect, it } from "vitest";

import { createParticles, isWeather, MAX_PARTICLES, particleCount, placeRaindrop, placeSnowflake } from "./weather";

const WIDTH = 1440;
const HEIGHT = 900;

describe("particle count", () => {
  it("is zero when the weather is off or has no intensity", () => {
    expect(particleCount({ kind: "off", intensity: 100 }, WIDTH, HEIGHT)).toBe(0);
    expect(particleCount({ kind: "snow", intensity: 0 }, WIDTH, HEIGHT)).toBe(0);
  });

  it("grows with intensity and window size", () => {
    const light = particleCount({ kind: "snow", intensity: 35 }, WIDTH, HEIGHT);

    expect(light).toBeGreaterThan(particleCount({ kind: "snow", intensity: 35 }, 390, 844));
    expect(light).toBeLessThan(particleCount({ kind: "snow", intensity: 100 }, WIDTH, HEIGHT));
  });

  it("never exceeds the limit", () => {
    expect(particleCount({ kind: "rain", intensity: 100 }, 7680, 4320)).toBe(MAX_PARTICLES);
  });

  it("still reacts to intensity on the largest windows", () => {
    expect(particleCount({ kind: "rain", intensity: 50 }, 7680, 4320)).toBe(MAX_PARTICLES / 2);
  });
});

describe.each([
  ["snowflake", placeSnowflake],
  ["raindrop", placeRaindrop],
])("%s", (_, place) => {
  const particles = createParticles();

  it("stays within reach of the window, however long it falls", () => {
    for (const particle of particles) {
      for (const time of [0, 1, 60, 5400]) {
        const { x, y } = place(particle, time, WIDTH, HEIGHT);

        expect(x).toBeGreaterThan(-150);
        expect(x).toBeLessThan(WIDTH + 150);
        expect(y).toBeGreaterThan(-40);
        expect(y).toBeLessThan(HEIGHT + 40);
      }
    }
  });

  it("falls while time passes and stands still while it does not", () => {
    const particle = { x: 0.5, y: 0.1, depth: 0.5 };
    const start = place(particle, 0, WIDTH, HEIGHT);

    expect(place(particle, 0.1, WIDTH, HEIGHT).y).toBeGreaterThan(start.y);
    expect(place(particle, 0, WIDTH, HEIGHT)).toEqual(start);
  });
});

it("accepts only known kinds and whole percentages", () => {
  expect(isWeather({ kind: "rain", intensity: 40 })).toBe(true);

  for (const value of [
    null,
    "rain",
    { kind: "fog", intensity: 40 },
    { kind: "rain" },
    { kind: "rain", intensity: 101 },
    { kind: "rain", intensity: 1.5 },
  ]) {
    expect(isWeather(value)).toBe(false);
  }
});
