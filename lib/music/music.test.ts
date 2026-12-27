import { expect, it } from "vitest";

import type { MusicLink } from "./music";

import { parseLink } from "./link";
import { addLink, DEFAULT_MUSIC, EXAMPLE_LINK, isMusicSettings, MAX_LINK_NAME_LENGTH, MAX_LINKS, removeLink, renameLink } from "./music";

const radio: MusicLink = { ...EXAMPLE_LINK, id: "a" };
const { music } = addLink(DEFAULT_MUSIC, radio);

it("offers an example that can be played", () => {
  expect(parseLink(EXAMPLE_LINK.address)).toEqual({ kind: EXAMPLE_LINK.kind, address: EXAMPLE_LINK.address });
});

it("adds a link once and removes it", () => {
  expect(music.links).toEqual([radio]);
  expect(addLink(music, { ...radio, id: "b", name: "Again" })).toEqual({ music, id: "a" });
  expect(removeLink(music, "a")).toEqual(DEFAULT_MUSIC);
});

it("keeps a name in one line and never leaves it empty", () => {
  const nameOf = (name: string) => addLink(DEFAULT_MUSIC, { ...radio, name }).music.links[0]!.name;

  expect(nameOf("  Night \n radio ")).toBe("Night radio");
  expect(nameOf("x".repeat(500))).toHaveLength(MAX_LINK_NAME_LENGTH);
  expect(nameOf(" ")).toBe("radio.stereoscenic.com");
});

it("stops at the limit", () => {
  const links = Array.from({ length: MAX_LINKS }, (_, index) => ({
    ...radio,
    id: `${index}`,
    address: `https://radio.example.com/${index}`,
  }));
  const full = { ...music, links };

  expect(isMusicSettings(full)).toBe(true);
  expect(addLink(full, radio)).toEqual({ music: full, id: null });
});

it.each([
  { ...music, volume: 101 },
  {
    ...music,
    links: [radio, radio],
  },
  {
    ...music,
    links: [
      { ...radio, address: "javascript:alert(1)" },
    ],
  },
  {
    ...music,
    links: [
      { ...radio, name: " " },
    ],
  },
  { volume: 50 },
])("refuses damaged data %#", (value) => {
  expect(isMusicSettings(value)).toBe(false);
});

it("gives a link its name later, unless it has another one by then", () => {
  const { music, id } = addLink(DEFAULT_MUSIC, { ...EXAMPLE_LINK, id: "a", name: "Radio" });

  expect(renameLink(music, id!, "Radio", " Rainy  jazz ").links[0]?.name).toBe("Rainy jazz");
  expect(renameLink(music, id!, "Other", "Rainy jazz")).toEqual(music);
  expect(renameLink(music, id!, "Radio", "  ")).toEqual(music);
});
