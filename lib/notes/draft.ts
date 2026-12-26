import type { Note, NoteCommand } from "./notes";

import { findNote } from "./notes";

export const SAVE_DELAY_MS = 600;

export type NoteDraft = {
  id: string;
  workspaceId: string;
  text: string;
  /** Typed since the last save. */
  dirty: boolean;
  /** The version from another tab was kept as a separate note. */
  conflict: boolean;
};

type DraftOptions = {
  /** Where a new note belongs. */
  getWorkspaceId: () => string;
  getNotes: () => Note[];
  /** Resolves to false if the text was dropped, because another tab is in control. */
  save: (command: NoteCommand) => Promise<boolean>;
  createId: () => string;
};

/** The note that is open. It saves itself shortly after typing stops. */
export function createNoteDraft({ getWorkspaceId, getNotes, save, createId }: DraftOptions) {
  const listeners = new Set<() => void>();

  let draft: NoteDraft | null = null;
  // The text that this draft started from.
  let base = "";
  let timeout: ReturnType<typeof setTimeout> | undefined;

  function set(next: NoteDraft | null) {
    draft = next;
    listeners.forEach(listener => listener());
  }

  async function flush() {
    clearTimeout(timeout);

    if (!draft?.dirty) {
      return;
    }

    const { id, workspaceId, text } = draft;
    const previousBase = base;
    const copyId = createId();
    const saving = save({
      type: "save",
      id,
      workspaceId,
      text,
      base,
      copyId,
    });

    // Another flush must not send this text again or compare with an older one.
    base = text;

    const kept = await saving;

    if (draft?.id !== id) {
      return;
    }

    // It stays unsaved here until this tab may save again.
    if (!kept) {
      base = previousBase;

      return;
    }

    const conflict = draft.conflict || findNote(getNotes(), copyId) !== undefined;

    if (draft.text === text) {
      set({ ...draft, dirty: false, conflict });
      sync();
    }
    else if (conflict !== draft.conflict) {
      set({ ...draft, conflict });
    }
  }

  /** Follows changes from other tabs, unless something was typed here meanwhile. */
  function sync() {
    if (!draft || draft.dirty) {
      return;
    }

    const saved = findNote(getNotes(), draft.id);

    if (saved && saved.text !== draft.text) {
      base = saved.text;
      set({ ...draft, text: saved.text });
    }
    else if (!saved && draft.text.trim() !== "") {
      set(null);
    }
  }

  return {
    get: () => draft,
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    open(id: string | null) {
      void flush();

      const saved = findNote(getNotes(), id);

      base = saved?.text ?? "";
      set({
        id: saved?.id ?? createId(),
        workspaceId: saved?.workspaceId ?? getWorkspaceId(),
        text: base,
        dirty: false,
        conflict: false,
      });
    },
    edit(text: string) {
      if (draft) {
        clearTimeout(timeout);
        timeout = setTimeout(flush, SAVE_DELAY_MS);
        set({ ...draft, text, dirty: true });
      }
    },
    flush,
    sync,
    close() {
      void flush();
      set(null);
    },
    /** Closes without saving, because the note is being deleted. */
    discard() {
      clearTimeout(timeout);
      set(null);
    },
  };
}
