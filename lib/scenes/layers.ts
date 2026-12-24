/**
 * Images on the screen, from bottom to top. A new scene goes on top and stays
 * transparent until it has loaded, so the old one remains visible until then.
 */
export type SceneLayer = {
  key: string;
  sceneId: string;
  loaded: boolean;
};

/** Requests a scene. Scenes that were requested earlier and have not loaded yet are dropped. */
export function showScene(layers: SceneLayer[], sceneId: string): SceneLayer[] {
  if (layers.at(-1)?.sceneId === sceneId) {
    return layers;
  }

  const loaded = layers.filter(layer => layer.loaded);
  const top = loaded.at(-1);

  if (top?.sceneId === sceneId) {
    return loaded;
  }

  // The number tells apart two layers of one scene while the first is still fading.
  const number = top
    ? Number.parseInt(top.key) + 1
    : 0;

  return [
    ...loaded,
    { key: `${number}-${sceneId}`, sceneId, loaded: false },
  ];
}

export function markLoaded(layers: SceneLayer[], key: string): SceneLayer[] {
  return layers.map(layer => layer.key === key
    ? { ...layer, loaded: true }
    : layer);
}

/** Removes a scene that failed to load. What was visible before stays. */
export function dropFailed(layers: SceneLayer[], key: string): SceneLayer[] {
  return layers.filter(layer => layer.key !== key || layer.loaded);
}

/** Removes what the top loaded scene covers once it has faded in. */
export function dropCovered(layers: SceneLayer[]): SceneLayer[] {
  return layers.slice(Math.max(0, layers.findLastIndex(layer => layer.loaded)));
}
