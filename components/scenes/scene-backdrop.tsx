import type { ReactNode, Ref } from "react";

import Image from "next/image";
import { memo, useEffect, useState } from "react";

import type { Scene } from "@/lib/scenes/catalog";
import type { SceneLayer } from "@/lib/scenes/layers";

import { findScene } from "@/lib/scenes/catalog";
import { dropCovered, dropFailed, markLoaded, showScene } from "@/lib/scenes/layers";

const FADE_MS = 600;

type SceneImagesProps = {
  sceneId: string;
  attempt: number;
  onLoad: () => void;
  onFail: (sceneId: string) => void;
};

const SceneImages = memo(({ sceneId, attempt, onLoad, onFail }: SceneImagesProps) => {
  const request = `${attempt}-${sceneId}`;
  const [shownRequest, setShownRequest] = useState(request);
  const [layers, setLayers] = useState<SceneLayer[]>(() => showScene([], sceneId));

  if (shownRequest !== request) {
    setShownRequest(request);
    setLayers(showScene(layers, sceneId));
  }

  useEffect(() => {
    if (dropCovered(layers).length === layers.length) {
      return;
    }

    const timeout = setTimeout(setLayers, FADE_MS, dropCovered);

    return () => clearTimeout(timeout);
  }, [layers]);

  return layers.map(({ key, sceneId: id, loaded }) => {
    const { description, image } = findScene(id);

    return (
      <Image
        key={key}
        fill
        src={image.src}
        alt={id === sceneId
          ? description
          : ""}
        // The image covers the window, so a tall window needs more than its own width.
        sizes={`max(100vw, ${Math.ceil(image.width / image.height * 100)}vh)`}
        loading="eager"
        fetchPriority="high"
        draggable={false}
        data-loaded={loaded}
        className="object-cover transition-opacity duration-600 ease-flow data-[loaded=false]:opacity-0"
        style={{ objectPosition: image.position }}
        onLoad={() => {
          setLayers(current => markLoaded(current, key));
          onLoad();
        }}
        onError={() => {
          setLayers(current => dropFailed(current, key));
          onFail(id);
        }}
      />
    );
  });
});

type SceneBackdropProps = {
  ref: Ref<HTMLElement>;
  /** Null until saved data has loaded, so that only the chosen scene is requested. */
  scene: Scene | null;
  /** A new number requests the scene again after a failure. */
  attempt: number;
  onLoad: () => void;
  onFail: (sceneId: string) => void;
  children?: ReactNode;
};

/** The scene behind every window. It takes focus in Zen, when nothing else is visible. */
export function SceneBackdrop({ ref, scene, attempt, onLoad, onFail, children }: SceneBackdropProps) {
  return (
    <section
      ref={ref}
      aria-label="Scene view"
      tabIndex={-1}
      className="absolute inset-0 overflow-hidden outline-none"
      style={{ backgroundColor: scene?.fallbackColor }}
    >
      {scene && <SceneImages sceneId={scene.id} attempt={attempt} onLoad={onLoad} onFail={onFail} />}
      {children}
    </section>
  );
}
