import type { CreateFrame } from "./embed";

import { createApiLoader } from "./script";

/** The part of the official interface that Flow uses. */
type YouTubePlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  nextVideo: () => void;
  getPlaylist: () => string[] | null | undefined;
  destroy: () => void;
};

type YouTubeApi = {
  Player: new (frame: HTMLIFrameElement, options: {
    events: {
      onReady: () => void;
      onStateChange: (event: { data: number }) => void;
      onError: (event: { data: number }) => void;
    };
  }) => YouTubePlayer;
};

const HOST = "https://www.youtube-nocookie.com/embed/";
const ENDED = 0;
const PLAYING = 1;
const PAUSED = 2;
const FORBIDDEN = [101, 150];

const loadApi = createApiLoader<YouTubeApi>({
  src: "https://www.youtube.com/iframe_api",
  callback: "onYouTubeIframeAPIReady",
  read: () => (window as unknown as { YT: YouTubeApi }).YT,
  leftovers: ["YT", "YTConfig"],
});

/** The address of the player for a link in the form of parseLink. */
export function toYouTubeEmbed(address: string, origin: string): string {
  const { searchParams } = new URL(address);
  const list = searchParams.get("list");
  const query = new URLSearchParams({ enablejsapi: "1", origin, playsinline: "1" });

  if (list) {
    query.set("list", list);
  }

  return `${HOST}${searchParams.get("v") ?? "videoseries"}?${query}`;
}

export const createYouTubeFrame: CreateFrame = (host, address, { onReady, onPlaying, onPaused, onEnded, onFail }) => {
  let player: YouTubePlayer | null = null;
  let ready = false;
  let closed = false;
  /** Videos of a playlist in a row that did not play. */
  let failures = 0;

  void loadApi().then(({ Player }) => {
    if (closed) {
      return;
    }

    const frame = document.createElement("iframe");

    frame.title = "YouTube player";
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    // YouTube has to know the page that shows its player.
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = toYouTubeEmbed(address, location.origin);
    host.replaceChildren(frame);
    player = new Player(frame, {
      events: {
        onReady: () => {
          ready = true;
          onReady();
        },
        onStateChange: ({ data }) => {
          if (data === PLAYING) {
            failures = 0;
            onPlaying();
          }
          else if (data === PAUSED) {
            onPaused();
          }
          else if (data === ENDED) {
            onEnded();
          }
        },
        onError: ({ data }) => {
          failures += 1;

          if (failures < Math.min(player?.getPlaylist?.()?.length ?? 1, 10)) {
            player?.nextVideo();
          }
          else {
            onFail(FORBIDDEN.includes(data)
              ? "forbidden"
              : "failed");
          }
        },
      },
    });
  }, () => onFail("failed"));

  return {
    play: () => ready && player?.playVideo(),
    pause: () => ready && player?.pauseVideo(),
    destroy() {
      closed = true;
      player?.destroy();
    },
  };
};
