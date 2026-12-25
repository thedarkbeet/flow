import { describe, expect, it } from "vitest";

import type { Note, NoteCommand } from "./notes";

import { applyNoteCommand, describeDate, describeNote, isNote, sortNotes } from "./notes";

const NOW = 1_000_000;

function save(text: string, base = ""): NoteCommand {
  return {
    type: "save",
    id: "a",
    workspaceId: "default",
    text,
    base,
    copyId: "copy",
  };
}

const [note] = applyNoteCommand([], save("Lab"), NOW) as [Note];

describe("saving", () => {
  it("creates a note and updates it", () => {
    expect(note).toMatchObject({
      id: "a",
      text: "Lab",
      createdAt: NOW,
      updatedAt: NOW,
    });
    expect(applyNoteCommand([note], save("Lab 2", "Lab"), NOW + 1))
      .toEqual([
        { ...note, text: "Lab 2", updatedAt: NOW + 1 },
      ]);
  });

  it("changes nothing for the same text", () => {
    const notes = [note];

    expect(applyNoteCommand(notes, save("Lab", "Older"), NOW + 1)).toBe(notes);
  });

  it("does not keep a blank note", () => {
    expect(applyNoteCommand([], save(" \n"), NOW)).toEqual([]);
    expect(applyNoteCommand([note], save(" ", "Lab"), NOW)).toEqual([]);
  });

  it("keeps both versions when another tab changed the note", () => {
    const theirs = { ...note, text: "Theirs", updatedAt: NOW + 1 };

    expect(applyNoteCommand([theirs], save("Mine", "Lab"), NOW + 2)).toEqual([
      { ...note, text: "Mine", updatedAt: NOW + 2 },
      { ...theirs, id: "copy" },
    ]);
    expect(applyNoteCommand([theirs], save("", "Lab"), NOW + 2)).toEqual([theirs]);
  });

  it("brings back a note that another tab deleted while this one was typing", () => {
    expect(applyNoteCommand([], save("Mine", "Lab"), NOW)).toMatchObject([
      { id: "a", text: "Mine" },
    ]);
  });
});

it("deletes a note", () => {
  const notes = [note];

  expect(applyNoteCommand(notes, { type: "delete", id: "a" }, NOW)).toEqual([]);
  expect(applyNoteCommand(notes, { type: "delete", id: "x" }, NOW)).toBe(notes);
});

it("shows the last edited note first", () => {
  expect(sortNotes([
    note,
    { ...note, id: "b", updatedAt: NOW + 5 },
  ]).map(({ id }) => id)).toEqual(["b", "a"]);
});

it.each([
  ["\n\n  HA lab, open questions \n\n- Failover took 4 seconds\n- Port 3", "HA lab, open questions", "Failover took 4 seconds"],
  ["Ботинки", "Ботинки", ""],
])("names a note by its first line", (text, name, detail) => {
  expect(describeNote({ ...note, text })).toEqual({ name, detail });
});

it("shows a time today, then a day, and the year when it differs", () => {
  const now = new Date(2026, 11, 24, 15).getTime();

  expect(describeDate(new Date(2026, 11, 24, 9, 5).getTime(), now)).toBe("09:05");
  expect(describeDate(new Date(2026, 11, 23, 23, 59).getTime(), now)).toBe("Yesterday");
  expect(describeDate(new Date(2026, 11, 20, 12).getTime(), now)).toBe("20 Dec");
  expect(describeDate(new Date(2025, 11, 20, 12).getTime(), now)).toBe("20 Dec 2025");
});

it("recognizes damaged notes", () => {
  expect(isNote(note)).toBe(true);

  for (const damage of [
    { text: "" },
    { text: 5 },
    { updatedAt: -1 },
    { id: "" },
  ]) {
    expect(isNote({
      ...note,
      ...damage,
    })).toBe(false);
  }
});
