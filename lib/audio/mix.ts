import { SOUNDS } from "./catalog";

export const MAX_MIX_NAME_LENGTH = 40;

/** Whole percent by sound ID. A sound that is missing is off. */
export type Levels = Record<string, number>;

export type Mix = {
  /** Unique, ignoring case. */
  name: string;
  levels: Levels;
};

export type SoundSettings = {
  volume: number;
  levels: Levels;
  mixes: Mix[];
  /** Name of the mix that the levels come from, or null once one was changed. */
  mix: string | null;
};

export const DEFAULT_SOUNDS: SoundSettings = {
  volume: 70,
  levels: { rain: 50, fireplace: 0, wind: 0 },
  mixes: [],
  mix: null,
};

export function setLevel(sounds: SoundSettings, id: string, level: number): SoundSettings {
  return {
    ...sounds,
    levels: { ...sounds.levels, [id]: level },
    mix: null,
  };
}

export function chooseMix(sounds: SoundSettings, name: string): SoundSettings {
  const mix = findMix(sounds, name);

  return mix
    ? { ...sounds, levels: mix.levels, mix: mix.name }
    : sounds;
}

/** Saves the current levels. A mix with the same name is replaced in its place. */
export function saveMix(sounds: SoundSettings, name: string): SoundSettings {
  const mix = {
    name: name.trim().slice(0, MAX_MIX_NAME_LENGTH),
    levels: sounds.levels,
  };

  if (mix.name === "") {
    return sounds;
  }

  const old = findMix(sounds, mix.name);

  return {
    ...sounds,
    mixes: old
      ? sounds.mixes.map(other => other === old
          ? mix
          : other)
      : [...sounds.mixes, mix],
    mix: mix.name,
  };
}

/** The levels stay, so a mix deleted by mistake can be saved again. */
export function deleteMix(sounds: SoundSettings, name: string): SoundSettings {
  const mix = findMix(sounds, name);

  return {
    ...sounds,
    mixes: sounds.mixes.filter(other => other !== mix),
    mix: sounds.mix === mix?.name
      ? null
      : sounds.mix,
  };
}

export function findMix(sounds: SoundSettings, name: string): Mix | undefined {
  const key = name.trim().toLowerCase();

  return sounds.mixes.find(mix => mix.name.toLowerCase() === key);
}

/** A sound that is missing is off. */
export function sameLevels(first: Levels, second: Levels): boolean {
  return [
    ...Object.keys(first),
    ...Object.keys(second),
  ].every(id => (first[id] ?? 0) === (second[id] ?? 0));
}

/** Loudness is not linear. Squaring makes the middle of the slider sound like half. */
export function toGain(level: number): number {
  return (level / 100) ** 2;
}

/** Sounds that have left the catalog keep their level, but nothing plays them. */
export function audibleSounds(levels: Levels): string[] {
  return SOUNDS.filter(sound => (levels[sound.id] ?? 0) > 0).map(sound => sound.id);
}

export function isSoundSettings(value: unknown): value is SoundSettings {
  return isRecord(value)
    && isLevel(value.volume)
    && isLevels(value.levels)
    && isMixes(value.mixes)
    && (value.mix === null || typeof value.mix === "string");
}

export function isMixes(value: unknown): value is Mix[] {
  return Array.isArray(value) && value.every(isMix);
}

function isMix(value: unknown): value is Mix {
  return isRecord(value)
    && typeof value.name === "string"
    && value.name !== ""
    && value.name.length <= MAX_MIX_NAME_LENGTH
    && isLevels(value.levels);
}

export function isLevels(value: unknown): value is Levels {
  return isRecord(value) && !Array.isArray(value) && Object.values(value).every(isLevel);
}

function isLevel(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 100;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
