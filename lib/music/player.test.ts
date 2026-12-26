import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { MusicPlayer } from "./player";
import type { StreamHandlers } from "./stream";

import { CONNECT_MS, createMusicPlayer, MAX_CONNECT_MS, NO_MUSIC } from "./player";

/** Behaves like the audio element of a browser, with answers given by the test. */
class FakeAudio extends EventTarget {
  preload = "";
  volume = 1;
  paused = true;
  ended = false;
  error: object | null = null;
  attributes: Record<string, string> = {};
  reject: (error: Error) => void = () => {};

  get src() {
    return this.attributes.src ?? "";
  }

  set src(value: string) {
    this.attributes.src = value;
    this.error = null;
    this.ended = false;
  }

  hasAttribute(name: string) {
    return name in this.attributes;
  }

  removeAttribute(name: string) {
    delete this.attributes[name];
  }

  load() {}

  play() {
    this.paused = false;

    return new Promise<void>((_, reject) => {
      this.reject = reject;
    });
  }

  pause() {
    this.paused = true;
  }

  tell(type: string) {
    this.dispatchEvent(new Event(type));
  }

  break() {
    this.error = {};
    this.tell("error");
  }
}

const station = { id: "a", address: "https://radio.example.com/live" };
const other = { id: "b", address: "https://radio.example.com/other" };
const named = (...names: string[]) => names.map(name => new File([], name));

let audio: FakeAudio;
let created: number;
let urls: Set<string>;
let player: MusicPlayer;

beforeEach(() => {
  vi.useFakeTimers();
  created = 0;
  urls = new Set();
  player = createMusicPlayer({
    createAudio: () => {
      created += 1;
      audio = new FakeAudio();

      return audio as unknown as HTMLAudioElement;
    },
    createUrl: (file) => {
      const url = `blob:${file.name}`;

      urls.add(url);

      return url;
    },
    revokeUrl: url => urls.delete(url),
  });
});

afterEach(() => {
  vi.useRealTimers();
});

it("connects only after play and closes the connection on stop", () => {
  player.setVolume(50);
  expect(created).toBe(0);

  player.playRadio(station);
  expect(audio.src).toBe(station.address);
  expect(audio.volume).toBe(0.25);
  expect(player.getSnapshot()).toMatchObject({ status: "loading", linkId: "a" });

  audio.tell("playing");
  expect(player.getSnapshot().status).toBe("playing");

  player.stop();
  expect(audio.hasAttribute("src")).toBe(false);
  expect(audio.paused).toBe(true);
  expect(player.getSnapshot().status).toBe("stopped");
});

it("never has a second element, and a late answer changes nothing", async () => {
  player.playRadio(station);

  const rejectFirst = audio.reject;

  player.playRadio(other);
  rejectFirst(new Error("AbortError"));
  await vi.runOnlyPendingTimersAsync();
  player.playRadio(other);
  audio.tell("playing");

  // The pause of the first station arrives after the second has started.
  audio.tell("pause");
  expect(created).toBe(1);
  expect(player.getSnapshot()).toMatchObject({ status: "playing", linkId: "b" });

  player.stop();
  audio.tell("playing");
  expect(player.getSnapshot().status).toBe("stopped");
});

it("reports a station that refuses, breaks off or stays silent", async () => {
  player.playRadio(station);
  audio.reject(new Error("NotSupportedError"));
  await vi.advanceTimersByTimeAsync(0);
  expect(player.getSnapshot().status).toBe("failed");

  player.playRadio(station);
  audio.tell("playing");
  audio.break();
  expect(player.getSnapshot().status).toBe("failed");

  player.playRadio(station);
  audio.tell("playing");
  audio.ended = true;
  audio.tell("ended");
  expect(player.getSnapshot().status).toBe("failed");

  player.playRadio(station);
  audio.tell("playing");
  await vi.advanceTimersByTimeAsync(CONNECT_MS * 2);
  expect(player.getSnapshot().status).toBe("playing");

  audio.tell("stalled");
  expect(player.getSnapshot().status).toBe("playing");
  audio.tell("waiting");
  expect(player.getSnapshot().status).toBe("loading");
  await vi.advanceTimersByTimeAsync(CONNECT_MS);
  expect(player.getSnapshot().status).toBe("failed");
  expect(audio.hasAttribute("src")).toBe(false);
});

it("waits longer while data arrives, but not forever", async () => {
  player.playRadio(station);
  await vi.advanceTimersByTimeAsync(CONNECT_MS * 2);
  expect(player.getSnapshot().status).toBe("loading");

  await vi.advanceTimersByTimeAsync(MAX_CONNECT_MS - CONNECT_MS * 2);
  expect(player.getSnapshot().status).toBe("failed");

  // Nothing arrives for a moment, and then the station answers.
  player.playRadio(station);
  audio.tell("stalled");
  await vi.advanceTimersByTimeAsync(CONNECT_MS - 1);
  audio.tell("progress");
  await vi.advanceTimersByTimeAsync(CONNECT_MS);
  expect(player.getSnapshot().status).toBe("loading");

  audio.tell("stalled");
  await vi.advanceTimersByTimeAsync(0);
  expect(player.getSnapshot().status).toBe("failed");
});

it("stops when a media key pauses it", () => {
  player.playRadio(station);
  audio.tell("playing");
  audio.pause();
  audio.tell("pause");

  expect(player.getSnapshot().status).toBe("stopped");
});

it("plays files in order, starts again and holds one address at a time", () => {
  player.setFiles(named("one.mp3", "two.mp3"));
  expect(player.getSnapshot()).toMatchObject({
    status: "stopped",
    files: { count: 2, index: 0, name: "one.mp3" },
  });
  expect(urls.size).toBe(0);

  player.playFiles();

  for (const name of ["one.mp3", "two.mp3", "one.mp3"]) {
    expect(player.getSnapshot().files?.name).toBe(name);
    expect([...urls]).toEqual([`blob:${name}`]);
    audio.tell("playing");
    audio.ended = true;
    audio.tell("pause");
    audio.tell("ended");
  }

  player.skipFile(-1);
  expect(player.getSnapshot().files?.name).toBe("one.mp3");
  player.skipFile(-1);
  expect(player.getSnapshot().files?.name).toBe("two.mp3");

  player.stop();
  expect(urls.size).toBe(0);
});

it("skips a file that does not play, and gives up when none does", () => {
  player.setFiles(named("one.mp3", "bad.wma", "three.mp3"));
  player.skipFile(1);
  audio.break();
  expect(player.getSnapshot()).toMatchObject({
    status: "loading",
    skipped: "bad.wma",
    files: { name: "three.mp3" },
  });

  audio.break();
  audio.break();
  expect(player.getSnapshot().status).toBe("failed");
  expect(urls.size).toBe(0);
});

it("keeps the files while a station plays", () => {
  player.setFiles(named("one.mp3", "two.mp3"));
  player.skipFile(1);
  player.playRadio(station);
  expect(urls.size).toBe(0);
  expect(player.getSnapshot()).toMatchObject({
    linkId: "a",
    files: { index: 1 },
  });

  audio.tell("playing");
  player.setFiles(named("three.mp3"));
  expect(player.getSnapshot()).toMatchObject({ status: "playing", linkId: "a" });

  player.playFiles();
  expect(player.getSnapshot()).toMatchObject({
    linkId: null,
    files: { name: "three.mp3" },
  });
});

it("releases everything", () => {
  player.setFiles(named("one.mp3"));
  player.playFiles();
  player.dispose();

  expect(urls.size).toBe(0);
  expect(player.getSnapshot()).toEqual(NO_MUSIC);
  expect(vi.getTimerCount()).toBe(0);
});

it("reads a station itself and falls back to its address if that is refused", () => {
  let handlers: StreamHandlers;
  const close = vi.fn();

  player = createMusicPlayer({
    createAudio: () => {
      audio = new FakeAudio();

      return audio as unknown as HTMLAudioElement;
    },
    read: (_, __, given) => {
      handlers = given;

      return { url: "blob:stream", close };
    },
  });

  player.playRadio(station);
  expect(audio.src).toBe("blob:stream");

  handlers!.onRefused();
  expect(close).toHaveBeenCalledOnce();
  expect(audio.src).toBe(station.address);
  expect(player.getSnapshot().status).toBe("loading");

  // An answer for a station that was left does not touch the next one.
  const late = handlers!;

  player.playRadio(other);
  late.onRefused();
  expect(audio.src).toBe("blob:stream");
});

it("gives up on a station that it reads itself when no data comes", () => {
  let handlers: StreamHandlers;

  player = createMusicPlayer({
    createAudio: () => {
      audio = new FakeAudio();

      return audio as unknown as HTMLAudioElement;
    },
    read: (_, __, given) => {
      handlers = given;

      return {
        url: "blob:stream",
        close() {},
      };
    },
  });

  player.playRadio(station);
  handlers!.onData();
  vi.advanceTimersByTime(CONNECT_MS);
  audio.tell("playing");
  expect(player.getSnapshot().status).toBe("playing");

  audio.tell("waiting");
  vi.advanceTimersByTime(CONNECT_MS);
  expect(player.getSnapshot().status).toBe("failed");
});
