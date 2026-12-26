import { useEffect, useLayoutEffect, useState } from "react";

import { createId } from "@/lib/id";
import { createNoteDraft } from "@/lib/notes/draft";

import type { TimerControls } from "./use-timer";

/** Keeps the open note above its window, so closing the window loses nothing. */
export function useNoteDraft({ notes, workspace, readOnly, getNotes, getWorkspaceId, changeNote, hasUnsavedNotes }: TimerControls) {
  const [draft] = useState(() => createNoteDraft({
    getWorkspaceId,
    getNotes,
    save: changeNote,
    createId,
  }));

  // The note belongs to the workspace that was open. It is saved and put away.
  useLayoutEffect(() => {
    if (draft.get()) {
      draft.close();
    }
  }, [draft, workspace.id]);

  useEffect(() => draft.sync(), [draft, notes]);

  useEffect(() => {
    if (!readOnly) {
      void draft.flush();
    }
  }, [draft, readOnly]);

  useEffect(() => {
    function onHide() {
      if (document.visibilityState === "hidden") {
        void draft.flush();
      }
    }

    function onLeave(event: BeforeUnloadEvent) {
      if (draft.get()?.dirty || hasUnsavedNotes()) {
        void draft.flush();
        // The browser asks in its own words.
        event.preventDefault();
      }
    }

    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onLeave);

    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onLeave);
    };
  }, [draft, hasUnsavedNotes]);

  return draft;
}

export type NoteDraftStore = ReturnType<typeof useNoteDraft>;
