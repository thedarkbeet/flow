import { expect, it } from "vitest";

import { describeLink, isParsedLink, MAX_ADDRESS_LENGTH, parseLink } from "./link";

const VIDEO = "https://www.youtube.com/watch?v=jfKfPfyJRdk";
const LIST = "PLOzDu-MXXLlhYF0AuKLQEQvIjoNwIW6Xh";
const PLAYLIST = "https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ";

it.each([
  ["https://www.youtube.com/watch?v=jfKfPfyJRdk&t=42s&pp=abc", VIDEO],
  ["http://m.youtube.com/watch?v=jfKfPfyJRdk", VIDEO],
  ["  youtube.com/watch?v=jfKfPfyJRdk  ", VIDEO],
  ["https://youtu.be/jfKfPfyJRdk?si=abc", VIDEO],
  ["https://www.youtube.com/live/jfKfPfyJRdk?feature=share", VIDEO],
  ["https://www.youtube-nocookie.com/embed/jfKfPfyJRdk", VIDEO],
  ["https://music.youtube.com/watch?v=jfKfPfyJRdk&list=RDAMVMjfKfPfyJRdk", VIDEO],
  [`https://www.youtube.com/playlist?list=${LIST}`, `https://www.youtube.com/playlist?list=${LIST}`],
  [`https://youtu.be/jfKfPfyJRdk?list=${LIST}`, `${VIDEO}&list=${LIST}`],
])("reads the YouTube link %s", (text, address) => {
  expect(parseLink(text)).toEqual({ kind: "youtube", address });
});

it.each([
  `${PLAYLIST}?si=abcdef`,
  "https://open.spotify.com/intl-de/playlist/37i9dQZF1DWZeKCadgRdKQ",
  "open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ",
  "spotify:playlist:37i9dQZF1DWZeKCadgRdKQ",
])("reads the Spotify link %s", (text) => {
  expect(parseLink(text)).toEqual({ kind: "spotify", address: PLAYLIST });
});

it("takes another https address for a station", () => {
  expect(parseLink("https://radio.example.com:8443/live?quality=high")).toEqual({
    kind: "radio",
    address: "https://radio.example.com:8443/live?quality=high",
  });
});

it.each([
  "",
  "jazz",
  "http://radio.example.com/live",
  "https://radio.example.com/live.m3u",
  "https://radio.example.com/live.m3u8?x=1",
  "https://person:secret@radio.example.com/live",
  "javascript:alert(1)//example.com",
  "data:audio/mpeg;base64,AAAA",
  "file:///C:/music/a.mp3",
  "https://www.youtube.com/@channel",
  "https://www.youtube.com/watch?v=\"><script>",
  "https://open.spotify.com/user/someone",
  "https://open.spotify.com/playlist/short",
  "spotify:playlist",
  `https://radio.example.com/${"x".repeat(MAX_ADDRESS_LENGTH)}`,
])("refuses %j", (text) => {
  expect(parseLink(text)).toBeNull();
});

it("accepts a stored address only in its one form", () => {
  expect(isParsedLink({ kind: "youtube", address: VIDEO })).toBe(true);
  expect(isParsedLink({ kind: "youtube", address: `${VIDEO}&t=42s` })).toBe(false);
  expect(isParsedLink({ kind: "radio", address: VIDEO })).toBe(false);
  expect(isParsedLink({ kind: "radio", address: 5 })).toBe(false);
});

it("names what a link leads to", () => {
  const describe = (text: string) => describeLink(parseLink(text)!);

  expect(describe("https://radio.example.com/live")).toBe("Radio");
  expect(describe(VIDEO)).toBe("YouTube video");
  expect(describe(`${VIDEO}&list=${LIST}`)).toBe("YouTube playlist");
  expect(describe(PLAYLIST)).toBe("Spotify playlist");
});
