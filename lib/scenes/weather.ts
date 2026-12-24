export type WeatherKind = "off" | "rain" | "snow";

export type Weather = {
  kind: WeatherKind;
  /** Percentage from 0 to 100. */
  intensity: number;
};

export const DEFAULT_WEATHER: Weather = { kind: "off", intensity: 35 };

/** Keeps drawing cheap on the largest screens. */
export const MAX_PARTICLES = 900;

const PARTICLES_PER_MEGAPIXEL = 240;

/** Where a particle starts and how near it is. All values go from 0 to 1. */
export type Particle = { x: number; y: number; depth: number };

export function isWeather(value: unknown): value is Weather {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const { kind, intensity } = value as Partial<Record<keyof Weather, unknown>>;

  return (kind === "off" || kind === "rain" || kind === "snow")
    && Number.isInteger(intensity)
    && (intensity as number) >= 0
    && (intensity as number) <= 100;
}

export function particleCount({ kind, intensity }: Weather, width: number, height: number): number {
  if (kind === "off") {
    return 0;
  }

  const full = width * height / 1_000_000 * PARTICLES_PER_MEGAPIXEL;

  return Math.round(Math.min(MAX_PARTICLES, full) * intensity / 100);
}

export function createParticles(random: () => number = Math.random): Particle[] {
  return Array.from({ length: MAX_PARTICLES }, () => ({
    x: random(),
    y: random(),
    depth: random(),
  }));
}

/*
 * Positions depend only on time, in seconds, and on the size of the window in
 * CSS pixels. Changing the intensity therefore adds or removes particles
 * without moving the others, and time that stands still gives a still picture.
 */

const SNOW_MARGIN = 16;

/** Moves a particle to a new place on every turn, so that no pattern repeats. */
const GOLDEN = 0.618034;

export function placeSnowflake({ x, y, depth }: Particle, time: number, width: number, height: number) {
  const fall = wrap(y, (20 + 45 * depth) * time, height + 2 * SNOW_MARGIN);
  const sway = 12 * Math.sin(time * (0.4 + 0.5 * depth) + x * 40);

  return {
    x: fraction(x + fall.turns * GOLDEN) * width + sway,
    y: fall.offset - SNOW_MARGIN,
    radius: 1 + 2.2 * depth,
    opacity: 0.4 + 0.4 * fraction(x * 7 + depth),
  };
}

/** Horizontal distance per pixel of fall. */
export const RAIN_SLANT = 0.12;

export function placeRaindrop({ x, y, depth }: Particle, time: number, width: number, height: number) {
  const length = 14 + 18 * depth;
  const span = height + 2 * length;
  const fall = wrap(y, (650 + 500 * depth) * time, span);
  const top = fall.offset - length;

  // Drops start further left, so the slant leaves no dry corner.
  const start = fraction(x + fall.turns * GOLDEN) * (width + RAIN_SLANT * span) - RAIN_SLANT * span;

  return {
    x: start + RAIN_SLANT * fall.offset,
    y: top,
    length,
    opacity: 0.18 + 0.27 * depth,
  };
}

function wrap(start: number, distance: number, span: number) {
  const travelled = start * span + distance;
  const turns = Math.floor(travelled / span);

  return { offset: travelled - turns * span, turns };
}

function fraction(value: number): number {
  return value - Math.floor(value);
}
