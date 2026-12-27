import { expect, it } from "vitest";

import type { ParsedLink } from "./link";

import { readLinkName } from "./names";

const video: ParsedLink = { kind: "youtube", address: "https://www.youtube.com/watch?v=aaaaaaaaaaa" };
const answer = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

it("asks the service of the link and never a station", async () => {
  const asked: unknown[] = [];
  const load = (async (url: unknown) => {
    asked.push(url);

    return new Response(JSON.stringify({ title: "Rainy jazz" }));
  }) as typeof fetch;

  expect(await readLinkName(video, load)).toBe("Rainy jazz");
  expect(await readLinkName({ kind: "radio", address: "https://radio.example.com/live" }, load)).toBeNull();
  expect(asked).toEqual(["https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Daaaaaaaaaaa"]);
});

it("has no name when the service does not give one", async () => {
  expect(await readLinkName(video, answer({}, 404))).toBeNull();
  expect(await readLinkName(video, answer({ title: 5 }))).toBeNull();
  expect(await readLinkName(video, answer(null))).toBeNull();
  expect(await readLinkName(video, () => Promise.reject(new TypeError("offline")))).toBeNull();
});
