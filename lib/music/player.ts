import { toGain } from "@/lib/audio/mix";

import type { OpenStream, Stream } from "./stream";

import { openStream } from "./stream";

/** A source that sends nothing for longer does not answer. */
export const CONNECT_MS = 15_000;

/** Edge reads up to a minute of a live MP3 stream before it plays. The wait ends here in any case. */
export const MAX_CONNECT_MS = 90_000;

export type PlayerSnapshot = {
  status: "stopped" | "loading" | "playing" | "failed";
  /** The link of the station, or null for files and before the first play. */
  linkId: string | null;
  /** The chosen files. They last until the page closes. */
  files: { count: number; index: number; name: string } | null;
  /** The last file that the browser could not play. */
  skipped: string | null;
};

export const NO_MUSIC: PlayerSnapshot = {
  status: "stopped",
  linkId: null,
  files: null,
  skipped: null,
};

type PlayerOptions = {
  createAudio?: () => HTMLAudioElement;
  createUrl?: (file: File) => string;
  revokeUrl?: (url: string) => void;
  read?: OpenStream;
};

/**
 * Plays radio stations and files with one audio element, so they can never
 * sound together. YouTube and Spotify have players of their own.
 */
export function createMusicPlayer({
  createAudio = () => new Audio(),
  createUrl = file => URL.createObjectURL(file),
  revokeUrl = url => URL.revokeObjectURL(url),
  read = openStream,
}: PlayerOptions = {}) {
  const listeners = new Set<() => void>();

  let snapshot = NO_MUSIC;
  let audio: HTMLAudioElement | null = null;
  let files: File[] = [];
  let fileUrl: string | null = null;
  /** A station that Flow reads itself. */
  let stream: Stream | null = null;
  let volume = 0;
  let connecting: ReturnType<typeof setTimeout> | undefined;
  let connectingSince = 0;
  /** The browser reports that no data arrives. */
  let stalled = false;
  /** Files in a row that did not play. */
  let failures = 0;
  /** Tells a late answer of an earlier source from the current one. */
  let attempt = 0;

  function update(patch: Partial<PlayerSnapshot>) {
    snapshot = {
      ...snapshot,
      ...patch,
    };
    listeners.forEach(listener => listener());
  }

  const isActive = () => snapshot.status === "loading" || snapshot.status === "playing";

  function open(): HTMLAudioElement {
    if (!audio) {
      const element = createAudio();

      element.preload = "none";
      element.volume = toGain(volume);
      element.addEventListener("playing", onPlaying);
      element.addEventListener("waiting", onWaiting);
      element.addEventListener("stalled", () => onData(false));
      element.addEventListener("progress", () => onData(true));
      element.addEventListener("pause", onPause);
      element.addEventListener("ended", onEnded);
      element.addEventListener("error", onError);
      audio = element;
    }

    return audio;
  }

  function onPlaying() {
    if (isActive()) {
      clearTimeout(connecting);
      failures = 0;
      update({ status: "playing" });
    }
  }

  function onWaiting() {
    if (snapshot.status === "playing") {
      // The element reports missing data only when it reads the address itself.
      stalled ||= stream !== null;
      update({ status: "loading" });
      expectSound();
    }
  }

  function onData(arrives: boolean) {
    stalled = !arrives;

    if (snapshot.status === "loading") {
      limitWait();
    }
  }

  /** The browser or a media key paused it. A station is not resumed from the middle. */
  function onPause() {
    if (snapshot.status === "playing" && audio?.paused && !audio.ended && !audio.error) {
      stop();
    }
  }

  function onEnded() {
    if (!isActive()) {
      return;
    }

    // A station has no end, so the connection was lost.
    if (snapshot.linkId === null) {
      skip(1);
    }
    else {
      fail();
    }
  }

  function onError() {
    if (isActive() && audio?.error) {
      fail();
    }
  }

  function expectSound() {
    connectingSince = Date.now();
    limitWait();
  }

  /** While data arrives the source is alive, even if nothing is heard yet. */
  function limitWait() {
    const limit = stalled
      ? CONNECT_MS
      : MAX_CONNECT_MS;

    clearTimeout(connecting);
    connecting = setTimeout(fail, Math.max(0, connectingSince + limit - Date.now()));
  }

  function fail() {
    if (snapshot.linkId !== null || snapshot.files === null) {
      release();
      update({ status: "failed" });

      return;
    }

    failures += 1;
    update({ skipped: snapshot.files.name });

    if (failures < files.length) {
      skip(1);
    }
    else {
      release();
      update({ status: "failed" });
    }
  }

  function start(src: string) {
    const element = open();
    const current = ++attempt;

    stalled = stream !== null;

    element.src = src;
    expectSound();
    element.play().catch(() => {
      // A newer source or Stop also ends the wait for this one.
      if (current === attempt && isActive()) {
        fail();
      }
    });
  }

  function startRadio(address: string) {
    const current = attempt;

    stream = read(address, open(), {
      onData: () => stream && onData(true),
      onRefused: () => {
        // The attempt that it belongs to is the one that start has made.
        if (current + 1 === attempt && isActive()) {
          closeStream();
          start(address);
        }
      },
    });
    start(stream?.url ?? address);
  }

  function closeStream() {
    stream?.close();
    stream = null;
  }

  function startFile(index: number) {
    const file = files[index]!;

    release();
    fileUrl = createUrl(file);
    update({
      status: "loading",
      linkId: null,
      files: { count: files.length, index, name: file.name },
    });
    start(fileUrl);
  }

  function skip(step: number) {
    if (snapshot.files) {
      startFile((snapshot.files.index + step + files.length) % files.length);
    }
  }

  /** Without a source the browser also closes the connection to a station. */
  function release() {
    clearTimeout(connecting);
    attempt += 1;
    closeStream();

    if (audio?.hasAttribute("src")) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }

    if (fileUrl !== null) {
      revokeUrl(fileUrl);
      fileUrl = null;
    }
  }

  function stop() {
    if (snapshot.status !== "stopped") {
      update({ status: "stopped" });
      release();
    }
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    setVolume(level: number) {
      volume = level;

      if (audio) {
        audio.volume = toGain(level);
      }
    },
    /** Call it from a click or a key press, like every other play. */
    playRadio({ id, address }: { id: string; address: string }) {
      release();
      update({ status: "loading", linkId: id });
      startRadio(address);
    },
    /** Replaces the earlier files. An empty choice changes nothing. */
    setFiles(chosen: readonly File[]) {
      if (chosen.length === 0) {
        return;
      }

      if (snapshot.linkId === null) {
        stop();
      }

      files = [...chosen];
      failures = 0;
      update({
        files: { count: files.length, index: 0, name: files[0]!.name },
        skipped: null,
      });
    },
    playFiles() {
      if (snapshot.files) {
        failures = 0;
        update({ skipped: null });
        startFile(snapshot.files.index);
      }
    },
    /** Chooses another file and plays it. */
    skipFile(step: 1 | -1) {
      failures = 0;
      update({ skipped: null });
      skip(step);
    },
    forgetFiles() {
      if (snapshot.linkId === null) {
        stop();
      }

      files = [];
      update({ files: null, skipped: null });
    },
    stop,
    dispose() {
      stop();
      release();
      files = [];
      audio = null;
      update(NO_MUSIC);
    },
  };
}

export type MusicPlayer = ReturnType<typeof createMusicPlayer>;
