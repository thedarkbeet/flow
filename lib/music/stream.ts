const TYPE = "audio/mpeg";

/** Sound that has been heard is dropped, or a station would fill the memory. */
const KEEP_BEHIND = 30;
const DROP_BEHIND = 60;

/** A source that sends faster than it plays has to wait. */
const MAX_AHEAD = 60;

export type StreamHandlers = {
  /** Data arrived, so the station is alive. */
  onData: () => void;
  /** The browser has to play the address itself: another format, or a station that forbids reading. */
  onRefused: () => void;
};

export type Stream = { url: string; close: () => void };

export type OpenStream = (address: string, audio: HTMLAudioElement, handlers: StreamHandlers) => Stream | null;

/**
 * Reads a live MP3 stream and hands it to the audio element. Edge would
 * otherwise read almost a minute of it before the first sound.
 */
export const openStream: OpenStream = (address, audio, { onData, onRefused }) => {
  if (typeof MediaSource === "undefined" || !MediaSource.isTypeSupported(TYPE)) {
    return null;
  }

  const source = new MediaSource();
  const url = URL.createObjectURL(source);
  const abort = new AbortController();
  const { signal } = abort;

  async function read() {
    let received = false;

    try {
      const response = await fetch(address, { signal, credentials: "omit", cache: "no-store" });
      const type = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();

      // A length means a file and not a station.
      if (!response.ok || !response.body || type !== TYPE || response.headers.has("content-length")) {
        abort.abort();
        onRefused();

        return;
      }

      const buffer = source.addSourceBuffer(TYPE);
      const reader = response.body.getReader();

      while (true) {
        const { value, done } = await reader.read();

        if (done || signal.aborted) {
          break;
        }

        received = true;
        onData();
        await settle(buffer, () => buffer.appendBuffer(value));

        if (audio.currentTime - start(buffer) > DROP_BEHIND) {
          await settle(buffer, () => buffer.remove(0, audio.currentTime - KEEP_BEHIND));
        }

        while (end(buffer) - audio.currentTime > MAX_AHEAD && !signal.aborted) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }
    catch {
      if (!signal.aborted && !received) {
        abort.abort();
        onRefused();

        return;
      }
    }

    // What has arrived plays to its end, and the element then reports it.
    if (!signal.aborted && source.readyState === "open") {
      source.endOfStream();
    }
  }

  source.addEventListener("sourceopen", () => void read(), { once: true });

  return {
    url,
    close() {
      abort.abort();
      URL.revokeObjectURL(url);
    },
  };
};

function start({ buffered }: SourceBuffer): number {
  return buffered.length > 0
    ? buffered.start(0)
    : 0;
}

function end({ buffered }: SourceBuffer): number {
  return buffered.length > 0
    ? buffered.end(buffered.length - 1)
    : 0;
}

/** A buffer does one thing at a time. */
function settle(buffer: SourceBuffer, change: () => void): Promise<void> {
  return new Promise((resolve, reject) => {
    buffer.addEventListener("updateend", () => resolve(), { once: true });

    try {
      change();
    }
    catch (error) {
      reject(error);
    }
  });
}
