import type { Note } from "@/lib/notes/notes";
import type { Task } from "@/lib/tasks/tasks";
import type { FocusRecord } from "@/lib/timer/timer";

import type { Settings } from "./schema";

import { isRecord, parseCompletion, parseNote, parseSettings, parseTask, SCHEMA_VERSION, SETTINGS_VERSION, UnreadableDataError } from "./schema";

const BACKUP_VERSION = 1;

/** Far more than years of notes, and little enough to read at once. */
export const MAX_BACKUP_BYTES = 50_000_000;

/** Everything except a session that is under way. */
export type Backup = {
  exportedAt: number;
  completedFocusCount: number;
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
    completedFocusCount: backup.completedFocusCount,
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

  const { version, exportedAt, completedFocusCount } = value;

  if (version !== BACKUP_VERSION || !isCount(exportedAt) || !isCount(completedFocusCount)) {
    throw new UnreadableDataError("Invalid backup");
  }

  return {
    exportedAt,
    completedFocusCount,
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
