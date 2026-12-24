import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SoundEngine } from "./engine";

import { SOUNDS } from "./catalog";
import { createSoundEngine, SILENT } from "./engine";

const ALL = {
  levels: { rain: 40, fireplace: 100, wind: 20 },
  volume: 50,
};

/** Reaches the target at once, so tests see where a fade ends. */
class FakeParam {
  value = 1;
  setTargetAtTime(value: number) {
    this.value = value;
  }
}

class FakeNode {
  gain = new FakeParam();
  buffer: unknown;
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  onended: (() => void) | null = null;
  started = false;
  stopped = false;
  target: unknown = null;

  connect(target: unknown) {
    this.target = target;

    return target;
  }

  disconnect() {
    this.target = null;
  }

  start() {
    this.started = true;
  }

  stop() {
    this.stopped = true;
  }
}

class FakeContext {
  currentTime = 0;
  destination = {};
  state = "running";
  gains: FakeNode[] = [];
  sources: FakeNode[] = [];
  resume = vi.fn(async () => {
    this.state = "running";
  });

  suspend = vi.fn(async () => {
    this.state = "suspended";
  });

  close = vi.fn(async () => {});

  createGain() {
    const node = new FakeNode();

    this.gains.push(node);

    return node;
  }

  createBufferSource() {
    const node = new FakeNode();

    this.sources.push(node);

    return node;
  }

  async decodeAudioData(data: unknown) {
    return data;
  }

  playing() {
    return this.sources.filter(source => source.started && !source.stopped);
  }

  /** How loud each playing source is, before the master volume. */
  levels() {
    return this.playing().map(source => (source.target as FakeNode).gain.value);
  }
}

let contexts: FakeContext[];
let broken: Set<string>;
let load: ReturnType<typeof vi.fn<(src: string) => Promise<ArrayBuffer>>>;
let engine: SoundEngine;

beforeEach(() => {
  vi.useFakeTimers();
  contexts = [];
  broken = new Set();
  load = vi.fn(async (src: string) => {
    if (broken.has(src)) {
      throw new Error("Offline");
    }

    return new ArrayBuffer(1);
  });
  engine = createSoundEngine({
    sounds: SOUNDS,
    load,
    createContext: () => {
      const context = new FakeContext();

      contexts.push(context);

      return context as unknown as AudioContext;
    },
  });
  engine.setMix(ALL);
});

afterEach(() => {
  vi.useRealTimers();
});

const settle = () => vi.advanceTimersByTimeAsync(0);

async function play() {
  engine.play();
  await settle();
}

it("makes no sound, context or request before the first play", async () => {
  engine.setMix({ ...ALL, volume: 90 });
  engine.setMuted(true);
  engine.setMuted(false);
  engine.wake();
  await settle();

  expect(contexts).toHaveLength(0);
  expect(load).not.toHaveBeenCalled();
});

it("loops every audible sound between its loop points", async () => {
  await play();

  expect(engine.getSnapshot()).toEqual({ ...SILENT, playing: true });
  expect(contexts[0].levels()).toHaveLength(3);
  expect(contexts[0].levels()[1]).toBe(1);
  expect(contexts[0].gains[0].gain.value).toBe(0.25);
  expect(contexts[0].sources[0]).toMatchObject({
    loop: true,
    loopStart: SOUNDS[0].loop.start,
    loopEnd: SOUNDS[0].loop.end,
  });
});

describe("never doubles a sound", () => {
  it("when Play, levels and Stop follow each other quickly", async () => {
    engine.play();
    engine.play();
    engine.setMix(ALL);
    engine.stop();
    engine.play();
    engine.setMix({
      ...ALL,
      levels: { ...ALL.levels, rain: 41 },
    });
    await settle();

    expect(contexts).toHaveLength(1);
    expect(contexts[0].playing()).toHaveLength(3);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("after a remount", async () => {
    await play();
    engine.dispose();

    expect(contexts[0].playing()).toHaveLength(0);
    expect(contexts[0].close).toHaveBeenCalled();
    expect(engine.getSnapshot()).toEqual(SILENT);

    await play();

    expect(contexts).toHaveLength(2);
    expect(contexts[1].playing()).toHaveLength(3);
  });

  it("when it is disposed while loading", async () => {
    engine.play();
    engine.dispose();
    await play();

    expect(contexts[0].sources).toHaveLength(0);
    expect(contexts[1].playing()).toHaveLength(3);
  });
});

it("stays silent if stopped while loading", async () => {
  engine.play();
  engine.stop();
  await settle();

  expect(contexts[0].sources).toHaveLength(0);
});

it("stops, releases the nodes and lets the audio device sleep", async () => {
  await play();
  engine.stop();
  contexts[0].sources.forEach(source => source.onended?.());
  await vi.advanceTimersByTimeAsync(1000);

  expect(contexts[0].playing()).toHaveLength(0);
  expect(contexts[0].sources.every(source => source.target === null)).toBe(true);
  expect(contexts[0].suspend).toHaveBeenCalledOnce();
});

it("does not suspend a sound that was started again", async () => {
  await play();
  engine.stop();
  await play();
  await vi.advanceTimersByTimeAsync(5000);

  expect(contexts[0].suspend).not.toHaveBeenCalled();
  expect(contexts[0].playing()).toHaveLength(3);
});

it("loads a sound once it is turned up and stops it at zero", async () => {
  engine.setMix({
    volume: 50,
    levels: { rain: 40 },
  });
  await play();

  expect(load).toHaveBeenCalledTimes(1);

  engine.setMix({
    volume: 50,
    levels: { rain: 0, wind: 100 },
  });
  await settle();

  expect(contexts[0].levels()).toEqual([1]);
  expect(load).toHaveBeenCalledTimes(2);
});

it("mutes everything and returns to the same levels", async () => {
  await play();

  const levels = contexts[0].levels();

  engine.setMuted(true);
  engine.setMix({ ...ALL, volume: 100 });

  expect(contexts[0].gains[0].gain.value).toBe(0);
  expect(contexts[0].levels()).toEqual(levels);

  engine.setMuted(false);

  expect(contexts[0].gains[0].gain.value).toBe(1);
});

describe("a sound that did not load", () => {
  beforeEach(async () => {
    broken.add(SOUNDS[1].file.src);
    await play();
  });

  it("is reported while the others play, and is not requested again by a slider", async () => {
    engine.setMix({ ...ALL, volume: 60 });
    await settle();

    expect(engine.getSnapshot().status).toEqual({ fireplace: "failed" });
    expect(contexts[0].playing()).toHaveLength(2);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("joins them after a retry", async () => {
    broken.clear();
    engine.retry("fireplace");
    await settle();

    expect(engine.getSnapshot().status).toEqual({});
    expect(contexts[0].playing()).toHaveLength(3);
  });

  it("is tried again by the next play", async () => {
    broken.clear();
    engine.stop();
    await play();

    expect(contexts[0].playing()).toHaveLength(3);
  });
});

it("reports every sound if the browser cannot play at all", () => {
  const silent = createSoundEngine({
    sounds: SOUNDS,
    load,
    createContext: () => {
      throw new Error("No audio");
    },
  });

  silent.setMix(ALL);
  silent.play();

  expect(silent.getSnapshot()).toMatchObject({
    playing: false,
    status: { rain: "failed", fireplace: "failed", wind: "failed" },
  });
});
