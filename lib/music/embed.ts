import type { ParsedLink } from "./link";

import { CAPABILITIES } from "./music";
import { createSpotifyFrame } from "./spotify";
import { createYouTubeFrame } from "./youtube";

/** A provider that is silent for longer does not answer. */
export const ANSWER_MS = 15_000;

export type FrameEvents = {
  onReady: () => void;
  onPlaying: () => void;
  onPaused: () => void;
  onEnded: () => void;
  onFail: (reason: "failed" | "forbidden") => void;
};

export type Frame = {
  play: () => void;
  pause: () => void;
  destroy: () => void;
};

/** Puts the official player into the element. It reports nothing after destroy. */
export type CreateFrame = (host: HTMLElement, address: string, events: FrameEvents) => Frame;

export type EmbedSnapshot = {
  linkId: string | null;
  status: "closed" | "loading" | "ready" | "playing" | "paused" | "failed" | "forbidden";
};

export const NO_EMBED: EmbedSnapshot = { linkId: null, status: "closed" };

/** Why a player is out of sight. */
export type Cover = "window" | "scroll" | "menu" | "tab";

type EmbedOptions = {
  frames?: { youtube: CreateFrame; spotify: CreateFrame };
};

/** Holds the one YouTube or Spotify player, and pauses it while nobody can see it. */
export function createEmbedPlayer({
  frames = { youtube: createYouTubeFrame, spotify: createSpotifyFrame },
}: EmbedOptions = {}) {
  const listeners = new Set<() => void>();
  const covers = new Set<Cover>();

  let snapshot = NO_EMBED;
  let host: HTMLElement | null = null;
  let frame: Frame | null = null;
  let kind: "youtube" | "spotify" = "youtube";
  let waiting: ReturnType<typeof setTimeout> | undefined;

  function update(next: EmbedSnapshot) {
    if (next.linkId !== snapshot.linkId || next.status !== snapshot.status) {
      snapshot = next;
      listeners.forEach(listener => listener());
    }
  }

  const setStatus = (status: EmbedSnapshot["status"]) => update({ ...snapshot, status });

  function isInSight() {
    return [...covers].every(cover => cover === "tab"
      ? !CAPABILITIES[kind].needsTab
      : !CAPABILITIES[kind].needsSight);
  }

  function release() {
    clearTimeout(waiting);
    frame?.destroy();
    frame = null;
    host?.replaceChildren();
  }

  function close() {
    release();
    update(NO_EMBED);
  }

  function fail(reason: "failed" | "forbidden") {
    release();
    setStatus(reason);
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    /** The player lives in this element, which has to stay in its place on the page. */
    setHost(element: HTMLElement | null) {
      if (element === null) {
        close();
      }

      host = element;
    },
    /** Connects to the provider, so call it only after a click or a key press. */
    open(link: ParsedLink & { id: string }) {
      release();

      if (!host || link.kind === "radio") {
        return;
      }

      kind = link.kind;
      update({ linkId: link.id, status: "loading" });

      let current = true;
      const when = (action: () => void) => () => {
        if (current) {
          action();
        }
      };

      const created = frames[kind](host, link.address, {
        onReady: when(() => {
          clearTimeout(waiting);

          if (snapshot.status === "loading") {
            setStatus("ready");

            // Spotify waits for its own button.
            if (kind === "youtube" && isInSight()) {
              frame?.play();
            }
          }
        }),
        onPlaying: when(() => {
          setStatus("playing");

          // A media key can start a player that is out of sight.
          if (!isInSight()) {
            frame?.pause();
          }
        }),
        onPaused: when(() => snapshot.status === "playing" && setStatus("paused")),
        onEnded: when(() => setStatus("ready")),
        onFail: reason => when(() => fail(reason))(),
      });

      frame = {
        ...created,
        destroy() {
          current = false;
          created.destroy();
        },
      };
      waiting = setTimeout(fail, ANSWER_MS, "failed");
    },
    play: () => frame?.play(),
    pause: () => frame?.pause(),
    close,
    /** A player that nobody sees pauses, and it does not continue by itself. */
    setCovered(cover: Cover, covered: boolean) {
      if (covered) {
        covers.add(cover);
      }
      else {
        covers.delete(cover);
      }

      if (snapshot.status === "playing" && !isInSight()) {
        frame?.pause();
      }
    },
  };
}

export type EmbedPlayer = ReturnType<typeof createEmbedPlayer>;
