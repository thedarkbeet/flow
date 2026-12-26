import type { Note } from "@/lib/notes/notes";
import type { Task } from "@/lib/tasks/tasks";
import type { FocusRecord } from "@/lib/timer/timer";
import type { Settings } from "@/lib/workspaces/settings";

import { DEFAULT_WORKSPACE_ID } from "@/lib/workspaces/workspace-id";

import { isFocusCounts, isRecord, parseCompletion, parseNote, parseSettings, parseTask, SCHEMA_VERSION, SETTINGS_VERSION, UnreadableDataError } from "./schema";

/** Version 2 counts focus sessions for each workspace. */
const BACKUP_VERSION = 2;

/** Far more than years of notes, and little enough to read at once. */
export const MAX_BACKUP_BYTES = 50_000_000;

/** Everything except a session that is under way. */
export type Backup = {
  exportedAt: number;
  focusCounts: Record<string, number>;
  settings: Settings;
  tasks: Task[];
  notes: Note[];
  completions: FocusRecord[];
};

export type BackupCounts = { tasks: number; notes: number; sessions: number };

/** The file was made by a newer Flow. */
export class NewerBackupError extends Error {}

export function countBackup({ tasks, notes, completions }: Backup): BackupCounts {
  return { tasks: tasks.length, notes: notes.length, sessions: completions.length };
}

export function serializeBackup(backup: Backup): string {
  const versioned = <Item>(item: Item) => ({ ...item, schemaVersion: SCHEMA_VERSION });

  return JSON.stringify({
    app: "flow",
    version: BACKUP_VERSION,
    exportedAt: backup.exportedAt,
    focusCounts: backup.focusCounts,
    settings: { ...backup.settings, schemaVersion: SETTINGS_VERSION },
    tasks: backup.tasks.map(versioned),
    notes: backup.notes.map(versioned),
    completions: backup.completions.map(versioned),
  }, null, 2);
}

/** Accepts a file completely or not at all. */
export function parseBackup(text: string): Backup {
  const value = parseJson(text);

  if (!isRecord(value) || value.app !== "flow") {
    throw new UnreadableDataError("Not a backup");
  }

  if (isNewer(value.version, BACKUP_VERSION) || (isRecord(value.settings) && isNewer(value.settings.schemaVersion, SETTINGS_VERSION))) {
    throw new NewerBackupError("Made by a newer version");
  }

  const { version, exportedAt } = value;
  const focusCounts = version === 1
    ? { [DEFAULT_WORKSPACE_ID]: value.completedFocusCount }
    : value.focusCounts;

  if (!(version === 1 || version === BACKUP_VERSION) || !isCount(exportedAt) || !isFocusCounts(focusCounts)) {
    throw new UnreadableDataError("Invalid backup");
  }

  return {
    exportedAt,
    focusCounts,
    settings: parseSettings(value.settings),
    tasks: parseList(value.tasks, parseTask, task => task.id),
    notes: parseList(value.notes, parseNote, note => note.id),
    completions: parseList(value.completions, parseCompletion, record => record.intervalId),
  };
}

function parseList<Item>(value: unknown, parse: (item: unknown) => Item, getId: (item: Item) => string): Item[] {
  if (!Array.isArray(value)) {
    throw new UnreadableDataError("Missing records");
  }

  const items = value.map(parse);

  if (new Set(items.map(getId)).size < items.length) {
    throw new UnreadableDataError("Repeated records");
  }

  return items;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  }
  catch {
    throw new UnreadableDataError("Not JSON");
  }
}

function isNewer(version: unknown, known: number): boolean {
  return Number.isSafeInteger(version) && (version as number) > known;
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
