export type Scene = {
  /** Saved in settings, so it never changes once released. */
  id: string;
  name: string;
  /** Text alternative of the image. */
  description: string;
  image: {
    /** Under public/. A changed image gets a new file name, because browsers cache the old one. */
    src: string;
    width: number;
    height: number;
    /** The part that stays visible when the window crops the image, as CSS object-position. */
    position: string;
  };
  /** Shown until the image has loaded, and instead of it if loading fails. */
  fallbackColor: string;
  rights: {
    author: string;
    license: string;
    /** Where the original comes from, or null for work made for Flow. */
    source: string | null;
    changes: string;
  };
};

const WINTER_BUS_STOP: Scene = {
  id: "winter-bus-stop",
  name: "Winter Bus Stop",
  description: "Lit bus shelter on a snowy city street at night, with apartment windows glowing behind frosted trees",
  image: {
    src: "/scenes/winter-bus-stop.jpg",
    width: 3440,
    height: 1935,
    position: "62% 58%",
  },
  fallbackColor: "#1a2740",
  rights: {
    author: "Flow",
    license: "Own work",
    source: null,
    changes: "Blender render, assembled from its 16:9 and ultrawide versions",
  },
};

/** The first scene is the default. */
export const SCENES: readonly Scene[] = [
  WINTER_BUS_STOP,
  {
    id: "evening-lake",
    name: "Evening lake",
    description: "Snow-covered mountains above a dark lake, with a strip of pink light under evening clouds",
    image: {
      src: "/scenes/evening-lake.jpg",
      width: 3840,
      height: 2160,
      position: "50% 30%",
    },
    fallbackColor: "#2a304c",
    rights: {
      author: "David Menke",
      license: "Public domain",
      source: "https://commons.wikimedia.org/wiki/File:View_of_snow_covered_mountains_dusk_scenics.jpg",
      changes: "Cropped to 16:9 and scaled down",
    },
  },
  {
    id: "snowy-valley",
    name: "Snowy valley",
    description: "Snow-covered forest and a misty valley under a pale blue sky",
    image: {
      src: "/scenes/snowy-valley.jpg",
      width: 3264,
      height: 1836,
      position: "50% 50%",
    },
    fallbackColor: "#c9dcf0",
    rights: {
      author: "Emily Morter",
      license: "CC0",
      source: "https://commons.wikimedia.org/wiki/File:Snow_covered_forest_in_Austria_(Unsplash).jpg",
      changes: "Cropped to 16:9",
    },
  },
];

export const DEFAULT_SCENE_ID = WINTER_BUS_STOP.id;

/** A saved scene may have left the catalog since. The default then takes its place. */
export function findScene(id: string): Scene {
  return SCENES.find(scene => scene.id === id) ?? WINTER_BUS_STOP;
}
