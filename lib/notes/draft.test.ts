import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { Note } from "./notes";

import { createNoteDraft, SAVE_DELAY_MS } from "./draft";
import { applyNoteCommand } from "./notes";

let notes: Note[];
let writes: string[];
let wait: Promise<void>;
let control: boolean;
let workspaceId: string;
let draft: ReturnType<typeof createNoteDraft>;

const theirs = (text: string) => notes.map(note => ({ ...note, text }));
const texts = () => notes.map(note => note.text);

beforeEach(() => {
  vi.useFakeTimers();
  notes = [];
  writes = [];
  wait = Promise.resolve();
  control = true;
  workspaceId = "default";

  let count = 0;

  draft = createNoteDraft({
    getWorkspaceId: () => workspaceId,
    getNotes: () => notes,
    save: async (command) => {
      await wait;

      if (!control) {
        return false;
      }

      notes = applyNoteCommand(notes, command, Date.now());

      if (command.type === "save") {
        writes.push(command.text);
      }

      return true;
    },
    createId: () => `id ${count++}`,
  });
});

afterEach(() => vi.useRealTimers());

it("saves a note in the workspace where it was opened", async () => {
  draft.open(null);
  draft.edit("Lab");
  workspaceId = "study";
  draft.close();
  await vi.advanceTimersByTimeAsync(0);
  expect(notes).toMatchObject([
    { text: "Lab", workspaceId: "default" },
  ]);
});

it("saves once, shortly after typing stops", async () => {
  draft.open(null);
  draft.edit("L");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS - 1);
  draft.edit("La");
  draft.edit("Lab");
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS - 1);
  expect(writes).toEqual([]);
  expect(draft.get()?.dirty).toBe(true);
  await vi.advanceTimersByTimeAsync(1);
  expect(writes).toEqual(["Lab"]);
  expect(draft.get()?.dirty).toBe(false);
});

it("saves at once when the note closes", async () => {
  draft.open(null);
  draft.edit("Lab");
  draft.close();
  await vi.advanceTimersByTimeAsync(0);
  expect(texts()).toEqual(["Lab"]);
  expect(draft.get()).toBeNull();
});

it("keeps typing during a slow save apart from a conflict", async () => {
  let release = () => {};

  draft.open(null);
  draft.edit("Lab");
  wait = new Promise((resolve) => {
    release = resolve;
  });
  void draft.flush();
  draft.edit("Lab 2");
  release();
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  expect(texts()).toEqual(["Lab 2"]);
  expect(draft.get()).toMatchObject({ text: "Lab 2", dirty: false, conflict: false });
});

it("follows another tab while nothing is typed here", async () => {
  draft.open(null);
  draft.edit("Lab");
  await draft.flush();
  notes = theirs("Lab, changed");
  draft.sync();
  expect(draft.get()?.text).toBe("Lab, changed");

  draft.edit("Lab, changed twice");
  await draft.flush();
  expect(texts()).toEqual(["Lab, changed twice"]);

  notes = [];
  draft.sync();
  expect(draft.get()).toBeNull();
});

it("keeps both versions when both tabs typed", async () => {
  draft.open(null);
  draft.edit("Lab");
  await draft.flush();
  draft.edit("Mine");
  notes = theirs("Theirs");
  draft.sync();
  expect(draft.get()?.text).toBe("Mine");
  await draft.flush();
  expect(texts()).toEqual(["Mine", "Theirs"]);
  expect(draft.get()).toMatchObject({ text: "Mine", conflict: true });
});

it("removes a note that was cleared, and brings it back with new text", async () => {
  draft.open(null);
  draft.edit("Lab");
  await draft.flush();
  draft.edit("");
  await draft.flush();
  expect(notes).toEqual([]);
  expect(draft.get()?.text).toBe("");
  draft.edit("Again");
  await draft.flush();
  expect(texts()).toEqual(["Again"]);
});

it("keeps the text while another tab is in control", async () => {
  draft.open(null);
  draft.edit("Lab");
  control = false;
  await draft.flush();
  expect(draft.get()).toMatchObject({ text: "Lab", dirty: true });
  control = true;
  await draft.flush();
  expect(texts()).toEqual(["Lab"]);
  expect(draft.get()?.dirty).toBe(false);
});

it("does not save a note that is being deleted", async () => {
  draft.open(null);
  draft.edit("Lab");
  draft.discard();
  await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
  expect(writes).toEqual([]);
});
