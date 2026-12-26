import { expect, it } from "vitest";

import { toYouTubeEmbed } from "./youtube";

const ORIGIN = "https://flow.example.com";

it("builds the address of the player for a video, a playlist and a video in one", () => {
  const list = "PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI";
  const read = (address: string) => {
    const { origin, pathname, searchParams } = new URL(toYouTubeEmbed(address, ORIGIN));

    expect(origin).toBe("https://www.youtube-nocookie.com");
    expect(searchParams.get("origin")).toBe(ORIGIN);

    return [
      pathname,
      searchParams.get("list"),
    ];
  };

  expect(read("https://www.youtube.com/watch?v=aaaaaaaaaaa")).toEqual(["/embed/aaaaaaaaaaa", null]);
  expect(read(`https://www.youtube.com/playlist?list=${list}`)).toEqual(["/embed/videoseries", list]);
  expect(read(`https://www.youtube.com/watch?v=aaaaaaaaaaa&list=${list}`)).toEqual(["/embed/aaaaaaaaaaa", list]);
});
