import type { Sound } from "./catalog";
import type { SoundSettings } from "./mix";

import { audibleSounds, toGain } from "./mix";

/** Time constants in seconds. A change is almost complete after three of them. */
const FADE = 0.15;
const ADJUST = 0.04;

/** Longer than a fade. */
const FADED_MS = 700;

type SoundStatus = "loading" | "failed";

export type EngineSnapshot = {
  playing: boolean;
  muted: boolean;
  /** Only sounds that are loading or did not load. */
  status: Readonly<Record<string, SoundStatus>>;
};

export const SILENT: EngineSnapshot = { playing: false, muted: false, status: {} };

type EngineOptions = {
  sounds: readonly Sound[];
  createContext?: () => AudioContext;
  load?: (src: string) => Promise<ArrayBuffer>;
};

type Graph = { context: AudioContext; master: GainNode };
type Track = { source: AudioBufferSourceNode; gain: GainNode };

/**
 * One audio graph per page. It is created by the first play, because browsers
 * allow sound only after the person has done something.
 */
export function createSoundEngine({
  sounds,
  createContext = () => new AudioContext(),
  load = fetchFile,
}: EngineOptions) {
  const listeners = new Set<() => void>();
  const tracks = new Map<string, Track>();
  const buffers = new Map<string, Promise<AudioBuffer>>();

  let snapshot = SILENT;
  let graph: Graph | null = null;
  let suspending: ReturnType<typeof setTimeout> | undefined;
  let levels: SoundSettings["levels"] = {};
  let volume = 0;

  function update(patch: Partial<EngineSnapshot>) {
    snapshot = {
      ...snapshot,
      ...patch,
    };
    listeners.forEach(listener => listener());
  }

  function setStatus(id: string, status: SoundStatus | null) {
    const { [id]: _, ...others } = snapshot.status;

    update({
      status: status
        ? { ...others, [id]: status }
        : others,
    });
  }

  function fade(param: AudioParam, value: number, seconds: number) {
    param.setTargetAtTime(value, graph!.context.currentTime, seconds);
  }

  function masterGain() {
    return snapshot.muted
      ? 0
      : toGain(volume);
  }

  function open(): Graph {
    if (!graph) {
      const context = createContext();
      const master = context.createGain();

      master.gain.value = masterGain();
      master.connect(context.destination);
      graph = { context, master };
    }

    return graph;
  }

  function read(sound: Sound, context: AudioContext) {
    let buffer = buffers.get(sound.id);

    if (!buffer) {
      buffer = load(sound.file.src).then(data => context.decodeAudioData(data));
      buffers.set(sound.id, buffer);
    }

    return buffer;
  }

  async function start(id: string) {
    const sound = sounds.find(({ id: other }) => other === id);

    if (!sound || !graph || tracks.has(id) || snapshot.status[id] === "loading") {
      return;
    }

    const current = graph;

    setStatus(id, "loading");

    try {
      const buffer = await read(sound, current.context);

      if (graph !== current) {
        return;
      }

      setStatus(id, null);

      // The person may have pressed Stop, or turned the sound off, while it was loading.
      if (snapshot.playing && (levels[id] ?? 0) > 0) {
        connect(sound, buffer, current);
      }
    }
    catch {
      if (graph === current) {
        buffers.delete(id);
        setStatus(id, "failed");
      }
    }
  }

  function connect(sound: Sound, buffer: AudioBuffer, { context, master }: Graph) {
    const source = context.createBufferSource();
    const gain = context.createGain();

    source.buffer = buffer;
    source.loop = true;
    source.loopStart = sound.loop.start;
    source.loopEnd = sound.loop.end;
    gain.gain.value = 0;
    source.connect(gain).connect(master);
    source.start(0, sound.loop.start);
    tracks.set(sound.id, { source, gain });
    fade(gain.gain, toGain(levels[sound.id] ?? 0), FADE);
  }

  function end(id: string, { source, gain }: Track) {
    tracks.delete(id);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    fade(gain.gain, 0, FADE);
    source.stop(graph!.context.currentTime + FADED_MS / 1000);
  }

  function startAudible() {
    for (const id of audibleSounds(levels)) {
      // A sound that failed waits for Try again or the next Play.
      if (snapshot.status[id] !== "failed") {
        void start(id);
      }
    }
  }

  function stop() {
    if (!snapshot.playing || !graph) {
      return;
    }

    const { context } = graph;

    tracks.forEach((track, id) => end(id, track));
    update({ playing: false });
    clearTimeout(suspending);
    suspending = setTimeout(() => {
      context.suspend().catch(() => {});
    }, FADED_MS + 100);
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    /** Never starts playback by itself. */
    setMix(settings: Pick<SoundSettings, "levels" | "volume">) {
      ({ levels, volume } = settings);

      if (!graph) {
        return;
      }

      fade(graph.master.gain, masterGain(), ADJUST);
      tracks.forEach((track, id) => {
        if ((levels[id] ?? 0) > 0) {
          fade(track.gain.gain, toGain(levels[id]), ADJUST);
        }
        else {
          end(id, track);
        }
      });

      if (snapshot.playing) {
        startAudible();
      }
    },
    setMuted(muted: boolean) {
      update({ muted });

      if (graph) {
        fade(graph.master.gain, masterGain(), ADJUST);
      }
    },
    /** Call it from a click or a key press. */
    play() {
      if (snapshot.playing) {
        return;
      }

      try {
        open();
      }
      catch {
        // No audio device or no Web Audio.
        update({
          status: Object.fromEntries(audibleSounds(levels).map(id => [id, "failed"])),
        });

        return;
      }

      clearTimeout(suspending);
      graph!.context.resume().catch(() => {});

      update({
        playing: true,
        status: Object.fromEntries(Object.entries(snapshot.status).filter(([, status]) => status === "loading")),
      });
      startAudible();
    },
    stop,
    retry(id: string) {
      setStatus(id, null);

      if (snapshot.playing) {
        void start(id);
      }
    },
    /** Continues after a phone call or another interruption. */
    wake() {
      if (snapshot.playing && graph?.context.state !== "running") {
        graph?.context.resume().catch(() => {});
      }
    },
    /** Releases everything. The next play builds a new graph. */
    dispose() {
      clearTimeout(suspending);
      tracks.forEach(({ source }) => source.stop());
      tracks.clear();
      buffers.clear();
      graph?.context.close().catch(() => {});
      graph = null;
      update({ playing: false, status: {} });
    },
  };
}

export type SoundEngine = ReturnType<typeof createSoundEngine>;

async function fetchFile(src: string): Promise<ArrayBuffer> {
  const response = await fetch(src);

  if (!response.ok) {
    throw new Error(`${src}: ${response.status}`);
  }

  return response.arrayBuffer();
}
