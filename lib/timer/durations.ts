const MINUTE_MS = 60_000;

/** Durations of the next interval in milliseconds. */
export type Durations = {
  focus: number;
  shortBreak: number;
  longBreak: number;
};

export const DEFAULT_DURATIONS: Durations = {
  focus: 25 * MINUTE_MS,
  shortBreak: 5 * MINUTE_MS,
  longBreak: 15 * MINUTE_MS,
};

type Limits = { min: number; max: number; step: number };

const LIMITS: Record<keyof Durations, Limits> = {
  focus: { min: 5 * MINUTE_MS, max: 180 * MINUTE_MS, step: 5 * MINUTE_MS },
  shortBreak: { min: MINUTE_MS, max: 30 * MINUTE_MS, step: MINUTE_MS },
  longBreak: { min: 5 * MINUTE_MS, max: 60 * MINUTE_MS, step: 5 * MINUTE_MS },
};

/** Returns the same value at a limit, which tells the control to stop there. */
export function stepDuration(key: keyof Durations, value: number, direction: 1 | -1): number {
  const { min, max, step } = LIMITS[key];

  return Math.min(max, Math.max(min, value + direction * step));
}

export function isDuration(key: keyof Durations, value: unknown): value is number {
  const { min, max } = LIMITS[key];

  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}
