import { useEffect, useState, useSyncExternalStore } from "react";

import type { SoundSettings } from "@/lib/audio/mix";

import { SOUNDS } from "@/lib/audio/catalog";
import { createSoundEngine, SILENT } from "@/lib/audio/engine";

/**
 * Owns the sound of this page. Use it above the windows, so that closing one
 * does not interrupt playback. It starts silent and only play makes a sound.
 */
export function useSounds({ levels, volume }: SoundSettings, allowed: boolean) {
  const [engine] = useState(() => createSoundEngine({ sounds: SOUNDS }));
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot, () => SILENT);

  useEffect(() => engine.setMix({ levels, volume }), [engine, levels, volume]);

  // A tab without controls could not be silenced.
  useEffect(() => {
    if (!allowed) {
      engine.stop();
    }
  }, [engine, allowed]);

  // Two tabs would play the same sounds twice, so the last one to start wins.
  useEffect(() => {
    const channel = typeof BroadcastChannel === "undefined"
      ? null
      : new BroadcastChannel("flow-sound");
    let wasPlaying = false;

    const unsubscribe = engine.subscribe(() => {
      const { playing } = engine.getSnapshot();

      if (playing && !wasPlaying) {
        channel?.postMessage("playing");
      }

      wasPlaying = playing;
    });

    if (channel) {
      channel.onmessage = () => engine.stop();
    }

    document.addEventListener("visibilitychange", engine.wake);

    return () => {
      document.removeEventListener("visibilitychange", engine.wake);
      unsubscribe();
      channel?.close();
      engine.dispose();
    };
  }, [engine]);

  return { ...snapshot, engine };
}

export type SoundControls = ReturnType<typeof useSounds>;
