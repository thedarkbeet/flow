export const MAX_NOTE_LENGTH = 100_000;

/** Plain text. The first line is the name. */
export type Note = {
  id: string;
  workspaceId: string;
  text: string;
  createdAt: number;
  updatedAt: number;
};

export type NoteCommand
  = | {
    type: "save";
    id: string;
    workspaceId: string;
    text: string;
    /** The text that was edited, blank for a new note. */
    base: string;
    /** ID for the version from another tab, if there is one. */
    copyId: string;
  }
  | { type: "delete"; id: string };

/** Returns the same array when nothing changed. A blank note is not kept. */
export function applyNoteCommand(notes: Note[], command: NoteCommand, now: number): Note[] {
  const saved = findNote(notes, command.id);

  if (command.type === "delete") {
    return saved
      ? notes.filter(note => note !== saved)
      : notes;
  }

  const { id, workspaceId, copyId } = command;
  const text = command.text.slice(0, MAX_NOTE_LENGTH);
  const blank = text.trim() === "";

  if (!saved) {
    return blank
      ? notes
      : [
          ...notes,
          {
            id,
            workspaceId,
            text,
            createdAt: now,
            updatedAt: now,
          },
        ];
  }

  if (text === saved.text) {
    return notes;
  }

  const conflict = saved.text !== command.base;

  if (blank) {
    return conflict
      ? notes
      : notes.filter(note => note !== saved);
  }

  const next = notes.map(note => note === saved
    ? { ...saved, text, updatedAt: now }
    : note);

  // Both versions stay. The person decides what to keep.
  return conflict
    ? [
        ...next,
        { ...saved, id: copyId },
      ]
    : next;
}

export function findNote(notes: Note[], id: string | null): Note | undefined {
  return notes.find(note => note.id === id);
}

/** The last edited one first. */
export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => b.updatedAt - a.updatedAt || (a.id < b.id
    ? -1
    : 1));
}

/** The first two lines that have text. */
export function describeNote({ text }: Note): { name: string; detail: string } {
  const lines: string[] = [];

  for (const match of text.matchAll(/\S.*/g)) {
    lines.push(match[0].trim().slice(0, 200));

    if (lines.length === 2) {
      break;
    }
  }

  return {
    name: lines[0] ?? "",
    // A list mark says nothing in a preview.
    detail: (lines[1] ?? "").replace(/^[-*•]\s+/, ""),
  };
}

/** Time for today, then a day, with the year only when it differs. */
export function describeDate(at: number, now: number): string {
  const date = new Date(at);
  const today = new Date(now);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  }

  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(date.getFullYear() !== today.getFullYear() && { year: "numeric" }),
  });
}

export function isNote(value: unknown): value is Note {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const note = value as Record<string, unknown>;

  return isId(note.id)
    && isId(note.workspaceId)
    && typeof note.text === "string"
    && note.text.trim() !== ""
    && note.text.length <= MAX_NOTE_LENGTH
    && isCount(note.createdAt)
    && isCount(note.updatedAt);
}

function isId(value: unknown): boolean {
  return typeof value === "string" && value !== "" && value.length <= 64;
}

function isCount(value: unknown): boolean {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
