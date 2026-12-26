import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { EmbedPlayer, FrameEvents } from "./embed";

import { ANSWER_MS, createEmbedPlayer, NO_EMBED } from "./embed";

const video = { id: "v", kind: "youtube" as const, address: "https://www.youtube.com/watch?v=aaaaaaaaaaa" };
const list = { id: "s", kind: "spotify" as const, address: "https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ" };

let made: { address: string; events: FrameEvents; calls: string[] }[];
let embed: EmbedPlayer;

const last = () => made.at(-1)!;
const status = () => embed.getSnapshot().status;

beforeEach(() => {
  vi.useFakeTimers();
  made = [];

  const create = (_: HTMLElement, address: string, events: FrameEvents) => {
    const calls: string[] = [];

    made.push({ address, events, calls });

    return {
      play: () => void calls.push("play"),
      pause: () => void calls.push("pause"),
      destroy: () => void calls.push("destroy"),
    };
  };

  embed = createEmbedPlayer({
    frames: { youtube: create, spotify: create },
  });
  embed.setHost({
    replaceChildren() {},
  } as unknown as HTMLElement);
});

afterEach(() => {
  vi.useRealTimers();
});

it("starts a video and leaves the start of Spotify to its own button", () => {
  embed.open(video);
  expect(embed.getSnapshot()).toEqual({ linkId: "v", status: "loading" });
  last().events.onReady();
  expect(last().calls).toEqual(["play"]);

  embed.open(list);
  last().events.onReady();
  expect(last().calls).toEqual([]);
  expect(status()).toBe("ready");
});

it("keeps one player and ignores what the earlier one still reports", () => {
  embed.open(video);
  embed.open(list);
  expect(made[0]!.calls).toEqual(["destroy"]);

  made[0]!.events.onPlaying();
  made[0]!.events.onFail("failed");
  expect(embed.getSnapshot()).toEqual({ linkId: "s", status: "loading" });

  embed.close();
  expect(embed.getSnapshot()).toEqual(NO_EMBED);
  expect(last().calls).toEqual(["destroy"]);
});

it.each(["window", "scroll", "menu", "tab"] as const)("pauses a video behind a %s and does not continue by itself", (cover) => {
  embed.open(video);
  last().events.onReady();
  last().events.onPlaying();
  embed.setCovered(cover, true);
  expect(last().calls).toEqual(["play", "pause"]);
  last().events.onPaused();
  expect(status()).toBe("paused");

  embed.setCovered(cover, false);
  expect(last().calls).toEqual(["play", "pause"]);
});

it("does not start a video that is out of sight, and pauses one that a media key starts", () => {
  embed.setCovered("window", true);
  embed.open(video);
  last().events.onReady();
  expect(last().calls).toEqual([]);

  last().events.onPlaying();
  expect(last().calls).toEqual(["pause"]);
});

it("lets Spotify play in a hidden tab but not in a hidden window", () => {
  embed.open(list);
  last().events.onReady();
  last().events.onPlaying();
  embed.setCovered("tab", true);
  expect(last().calls).toEqual([]);
  embed.setCovered("window", true);
  expect(last().calls).toEqual(["pause"]);
});

it("gives up on a provider that is silent, and removes its player", () => {
  embed.open(list);
  vi.advanceTimersByTime(ANSWER_MS);
  expect(status()).toBe("failed");
  expect(last().calls).toEqual(["destroy"]);

  embed.open(video);
  last().events.onReady();
  vi.advanceTimersByTime(ANSWER_MS);
  expect(status()).toBe("ready");
  last().events.onFail("forbidden");
  expect(status()).toBe("forbidden");
});
