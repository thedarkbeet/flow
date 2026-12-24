export type Sound = {
  /** Saved in settings, so it never changes once released. */
  id: string;
  name: string;
  file: {
    /** Under public/. A changed recording gets a new file name, because browsers cache the old one. */
    src: string;
    bytes: number;
    seconds: number;
  };
  /**
   * Seconds in the file. The recording continues past both points, so a decoder
   * that adds a little silence at the start does not break the loop.
   */
  loop: { start: number; end: number };
  rights: {
    author: string;
    license: string;
    source: string;
    changes: string;
  };
};

export const SOUNDS: readonly Sound[] = [
  {
    id: "rain",
    name: "Rain",
    file: { src: "/sounds/attic-rain.mp3", bytes: 977232, seconds: 61 },
    loop: { start: 0.25, end: 60.25 },
    rights: {
      author: "TSP-Talk",
      license: "CC0",
      source: "https://freesound.org/s/845519/",
      changes: "60 seconds of the preview, looped with a crossfade, volume adjusted",
    },
  },
  {
    id: "fireplace",
    name: "Fireplace",
    file: { src: "/sounds/wood-fire.mp3", bytes: 433049, seconds: 27 },
    loop: { start: 0.25, end: 26.25 },
    rights: {
      author: "PagDev",
      license: "CC0",
      source: "https://opengameart.org/content/fireplace-sound-loop",
      changes: "26 seconds, looped with a crossfade, compressed, volume adjusted",
    },
  },
  {
    id: "wind",
    name: "Wind",
    file: { src: "/sounds/winter-wind.mp3", bytes: 977232, seconds: 61 },
    loop: { start: 0.25, end: 60.25 },
    rights: {
      author: "WhiteNoiseSleeper",
      license: "CC0",
      source: "https://freesound.org/s/725604/",
      changes: "60 seconds of the preview, looped with a crossfade, volume adjusted",
    },
  },
];
