import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { DEFAULT_SCENE_ID, findScene, SCENES } from "./catalog";

/** Reads the size from the frame header of a JPEG file. */
function jpegSize(path: string) {
  const file = readFileSync(path);
  let offset = 2;

  while (offset < file.length) {
    const marker = file.readUInt16BE(offset);

    if (marker === 0xFFC0 || marker === 0xFFC2) {
      return {
        width: file.readUInt16BE(offset + 7),
        height: file.readUInt16BE(offset + 5),
      };
    }

    offset += 2 + file.readUInt16BE(offset + 2);
  }

  throw new Error(`No frame header in ${path}`);
}

describe("scene catalog", () => {
  it("has a unique ID for every scene", () => {
    expect(new Set(SCENES.map(scene => scene.id)).size).toBe(SCENES.length);
  });

  it.each(SCENES)("$name matches its bundled file and records its rights", ({ image, fallbackColor, rights }) => {
    expect(jpegSize(`public${image.src}`)).toEqual({ width: image.width, height: image.height });
    expect(fallbackColor).toMatch(/^#[0-9a-f]{6}$/);
    expect(rights.author && rights.license && rights.changes).toBeTruthy();
    expect(rights.source !== null || rights.license === "Own work").toBe(true);
  });

  it("falls back to the default for a scene that is no longer there", () => {
    expect(findScene("evening-lake").name).toBe("Evening lake");
    expect(findScene("removed").id).toBe(DEFAULT_SCENE_ID);
  });
});
