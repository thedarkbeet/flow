import { describe, expect, it } from "vitest";

import type { SceneLayer } from "./layers";

import { dropCovered, dropFailed, markLoaded, showScene } from "./layers";

const ids = (layers: SceneLayer[]) => layers.map(layer => `${layer.sceneId}${layer.loaded ? "" : "?"}`);
const top = (layers: SceneLayer[]) => layers.at(-1)!.key;

function loadedScene(id: string, below: SceneLayer[] = []) {
  const layers = showScene(below, id);

  return markLoaded(layers, top(layers));
}

describe("scene layers", () => {
  it("keeps the old scene until the new one has loaded and faded in", () => {
    const requested = showScene(loadedScene("a"), "b");

    expect(ids(requested)).toEqual(["a", "b?"]);
    expect(ids(dropCovered(requested))).toEqual(["a", "b?"]);

    const loaded = markLoaded(requested, top(requested));

    expect(ids(loaded)).toEqual(["a", "b"]);
    expect(ids(dropCovered(loaded))).toEqual(["b"]);
  });

  it("drops a request that a newer one replaced", () => {
    expect(ids(showScene(showScene(loadedScene("a"), "b"), "c"))).toEqual(["a", "c?"]);
    expect(ids(showScene(showScene(loadedScene("a"), "b"), "a"))).toEqual(["a"]);
  });

  it("fades back to a scene that is still underneath", () => {
    const layers = showScene(loadedScene("b", loadedScene("a")), "a");

    expect(ids(layers)).toEqual(["a", "b", "a?"]);
    expect(new Set(layers.map(layer => layer.key)).size).toBe(3);
  });

  it("keeps the old scene when the new one fails, and can try again", () => {
    const requested = showScene(loadedScene("a"), "b");
    const failed = dropFailed(requested, top(requested));

    expect(ids(failed)).toEqual(["a"]);
    expect(ids(showScene(failed, "b"))).toEqual(["a", "b?"]);
  });

  it("does not remove an image that has already loaded", () => {
    const layers = loadedScene("a");

    expect(dropFailed(layers, top(layers))).toEqual(layers);
  });

  it("changes nothing when the scene is already requested", () => {
    const layers = showScene([], "a");

    expect(showScene(layers, "a")).toBe(layers);
  });
});
