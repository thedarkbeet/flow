import { expect, it } from "vitest";

import type { MusicLink } from "./music";

import { NO_EMBED } from "./embed";
import { NO_MUSIC } from "./player";
import { describeProblem } from "./problem";

const station: MusicLink = {
  id: "r",
  kind: "radio",
  address: "https://radio.example.com/live",
  name: "Radio",
};
const video: MusicLink = {
  id: "v",
  kind: "youtube",
  address: "https://www.youtube.com/watch?v=aaaaaaaaaaa",
  name: "Video",
};
const album: MusicLink = {
  id: "s",
  kind: "spotify",
  address: "https://open.spotify.com/album/37i9dQZF1DWZeKCadgRdKQ",
  name: "Album",
};

it("describes only the chosen source", () => {
  const own = { ...NO_MUSIC, status: "failed" as const, linkId: "r" };

  expect(describeProblem(station, own, NO_EMBED)?.title).toBe("The station does not answer");
  expect(describeProblem({ ...station, id: "other" }, own, NO_EMBED)).toBeNull();
  expect(describeProblem(video, own, NO_EMBED)).toBeNull();
});

it("leads to the site of the provider", () => {
  expect(describeProblem(video, NO_MUSIC, { linkId: "v", status: "forbidden" })).toMatchObject({
    title: "This video plays only on YouTube",
    retry: false,
    site: { address: video.address },
  });
  expect(describeProblem(album, NO_MUSIC, { linkId: "s", status: "failed" })).toMatchObject({
    title: "Spotify does not answer",
    detail: "Check the connection and that the album is public.",
    retry: true,
  });
});

it("tells a skipped file from files that all failed", () => {
  const files = { count: 2, index: 1, name: "b.mp3" };

  expect(describeProblem(null, {
    ...NO_MUSIC,
    status: "playing",
    files,
    skipped: "a.wma",
  }, NO_EMBED)?.title).toBe("a.wma was skipped");
  expect(describeProblem(null, {
    ...NO_MUSIC,
    status: "failed",
    files,
    skipped: "b.mp3",
  }, NO_EMBED)?.title).toBe("These files cannot be played");
});
