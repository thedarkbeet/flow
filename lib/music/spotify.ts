import type { CreateFrame } from "./embed";

import { createApiLoader } from "./script";

/** The part of the official interface that Flow uses. */
type SpotifyController = {
  addListener: {
    (event: "ready", listener: () => void): void;
    (event: "playback_update", listener: (event: { data: { isPaused: boolean } }) => void): void;
  };
  resume: () => void;
  pause: () => void;
  destroy: () => void;
};

type SpotifyApi = {
  createController: (
    element: HTMLElement,
    options: { url: string; width: string; height: string },
    callback: (controller: SpotifyController) => void,
  ) => void;
};

const loadApi = createApiLoader<SpotifyApi>({
  src: "https://open.spotify.com/embed/iframe-api/v1",
  callback: "onSpotifyIframeApiReady",
  read: argument => argument as SpotifyApi,
  leftovers: ["SpotifyIframeConfig"],
});

/** Spotify reports no errors. A player that does not become ready has failed. */
export const createSpotifyFrame: CreateFrame = (host, address, { onReady, onPlaying, onPaused, onFail }) => {
  let controller: SpotifyController | null = null;
  let closed = false;

  void loadApi().then((api) => {
    if (closed) {
      return;
    }

    const place = document.createElement("div");

    host.replaceChildren(place);
    api.createController(place, { url: address, width: "100%", height: "100%" }, (created) => {
      if (closed) {
        created.destroy();

        return;
      }

      controller = created;
      created.addListener("ready", onReady);
      created.addListener("playback_update", ({ data: { isPaused } }) => isPaused
        ? onPaused()
        : onPlaying());
    });
  }, () => onFail("failed"));

  return {
    play: () => controller?.resume(),
    pause: () => controller?.pause(),
    destroy() {
      closed = true;
      controller?.destroy();
    },
  };
};
