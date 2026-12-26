import { useCallback, useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

import type { ParsedLink } from "@/lib/music/link";
import type { MusicLink } from "@/lib/music/music";

import { createId } from "@/lib/id";
import { createEmbedPlayer, NO_EMBED } from "@/lib/music/embed";
import { describeLink } from "@/lib/music/link";
import { addLink, findLink, removeLink, renameLink } from "@/lib/music/music";
import { readLinkName } from "@/lib/music/names";
import { createMusicPlayer, NO_MUSIC } from "@/lib/music/player";
import { describeProblem } from "@/lib/music/problem";

import type { TimerControls } from "./use-timer";

/** The source of a workspace that plays files. They have no link and no ID. */
const FILES = "files";

/**
 * Owns the music of this page. Use it above the windows, so that closing one
 * does not interrupt playback. One source plays at a time, and only a person
 * starts it.
 */
export function useMusic({ settings: { music, musicId }, workspace, readOnly, changeMusic, chooseMusic, loading }: TimerControls) {
  const [player] = useState(() => createMusicPlayer());
  const [embed] = useState(() => createEmbedPlayer());
  const own = useSyncExternalStore(player.subscribe, player.getSnapshot, () => NO_MUSIC);
  const shown = useSyncExternalStore(embed.subscribe, embed.getSnapshot, () => NO_EMBED);

  // Files last as long as the page, and so does the choice of them.
  const [filesIn, setFilesIn] = useState<readonly string[]>([]);
  const files = own.files !== null && filesIn.includes(workspace.id);
  const link = files
    ? null
    : findLink(music, musicId) ?? null;
  const chosen = files
    ? FILES
    : link?.id ?? null;

  const ownActive = own.status === "loading" || own.status === "playing";
  const frameOpen = shown.status !== "closed" && shown.status !== "failed" && shown.status !== "forbidden";
  const active = ownActive || frameOpen;

  useEffect(() => player.setVolume(music.volume), [player, music.volume]);

  const stop = useCallback(() => {
    player.stop();
    embed.close();
  }, [player, embed]);

  function play(next: MusicLink) {
    if (next.kind === "radio") {
      embed.close();
      player.playRadio(next);
    }
    else {
      player.stop();
      embed.open(next);
    }
  }

  function playFiles() {
    embed.close();
    player.playFiles();
  }

  // Another workspace, another tab or a removed link can change the choice.
  // A provider connects only after a press, so its player waits for one.
  const follow = useEffectEvent(() => {
    const current = ownActive
      ? own.linkId ?? FILES
      : shown.linkId;

    if (loading || current === null || current === chosen) {
      return;
    }

    if (!active || chosen === null || (link && link.kind !== "radio")) {
      stop();
    }
    else if (link) {
      play(link);
    }
    else {
      playFiles();
    }
  });

  useEffect(() => follow(), [chosen]);

  // A tab without controls could not be silenced.
  useEffect(() => {
    if (readOnly) {
      stop();
    }
  }, [readOnly, stop]);

  // The last tab to start plays alone, as with sounds.
  useEffect(() => {
    const channel = typeof BroadcastChannel === "undefined"
      ? null
      : new BroadcastChannel("flow-music");
    let wasPlaying = false;

    function announce() {
      const { status } = player.getSnapshot();
      const playing = status === "loading" || status === "playing" || embed.getSnapshot().status === "playing";

      if (playing && !wasPlaying) {
        channel?.postMessage("playing");
      }

      wasPlaying = playing;
    }

    function onVisibility() {
      embed.setCovered("tab", document.visibilityState === "hidden");
    }

    const unsubscribe = [
      player.subscribe(announce),
      embed.subscribe(announce),
    ];

    if (channel) {
      channel.onmessage = () => {
        player.stop();
        embed.pause();
      };
    }

    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      unsubscribe.forEach(end => end());
      channel?.close();
      player.dispose();
      embed.close();
    };
  }, [player, embed]);

  const leaveFiles = () => setFilesIn(filesIn.filter(id => id !== workspace.id));

  /** If music plays, the new choice takes over. */
  function choose(next: MusicLink) {
    leaveFiles();
    void chooseMusic(next.id);

    if (active && next.id !== chosen) {
      play(next);
    }
  }

  return {
    player,
    embed,
    own,
    frame: shown,
    /** Whether the player of a provider takes space in the window. */
    frameOpen,
    links: music.links,
    volume: music.volume,
    link,
    files: own.files,
    filesChosen: files,
    /** Something is loaded, so there is something to stop. */
    active,
    playing: ownActive || shown.status === "playing",
    problem: chosen === null
      ? null
      : describeProblem(link, own, shown),
    stop,
    choose,
    play: () => {
      if (link) {
        play(link);
      }
      else {
        playFiles();
      }
    },
    chooseFiles() {
      if (!filesIn.includes(workspace.id)) {
        setFilesIn([...filesIn, workspace.id]);
      }

      if (active) {
        playFiles();
      }
    },
    addFiles(added: File[]) {
      if (added.length === 0) {
        return;
      }

      const wasActive = active;

      player.setFiles(added);
      setFilesIn([
        ...filesIn.filter(id => id !== workspace.id),
        workspace.id,
      ]);

      if (wasActive) {
        playFiles();
      }
    },
    removeFiles() {
      setFilesIn([]);
      player.forgetFiles();
    },
    /** Saves and chooses a link. False means that there are too many. */
    add(parsed: ParsedLink, name?: string): boolean {
      const added: MusicLink = {
        ...parsed,
        id: createId(),
        name: name ?? describeLink(parsed),
      };
      const result = addLink(music, added);
      const saved = result.id === null
        ? undefined
        : findLink(result.music, result.id);

      if (!saved) {
        return false;
      }

      void changeMusic(() => result.music);
      leaveFiles();
      void chooseMusic(saved.id);

      // A pasted player shows at once. A station waits for Play, unless music plays already.
      if (saved.kind !== "radio" || active) {
        play(saved);
      }

      if (saved.id === added.id && parsed.kind !== "radio") {
        void readLinkName(parsed).then((answer) => {
          if (answer !== null) {
            void changeMusic(latest => renameLink(latest, added.id, added.name, answer));
          }
        });
      }

      return true;
    },
    remove(id: string) {
      if (id === chosen) {
        stop();
      }

      void changeMusic(latest => removeLink(latest, id));
    },
    setVolume: (volume: number) => changeMusic(latest => ({ ...latest, volume })),
  };
}

export type MusicControls = ReturnType<typeof useMusic>;
