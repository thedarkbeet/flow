import type { FocusRecord } from "@/lib/timer/timer";

import type { Calendar, Day } from "./calendar";

export type Total = {
  durationMs: number;
  sessions: number;
};

export type DayTotal = Total & { day: Day };

/** A week is named by its first day. */
export type WeekTotal = Total & { week: Day };

export type WorkspaceTotal = Total & { workspaceId: string };

/** Sessions without a task are counted together for each workspace. */
export type TaskTotal = WorkspaceTotal & { taskId: string | null };

/** All sessions together, each counted once. */
export function totalOf(records: FocusRecord[]): Total {
  return sum(uniqueSessions(records));
}

/** Days with at least one session, the latest first. */
export function totalsByDay(records: FocusRecord[], calendar: Calendar): DayTotal[] {
  return group(records, ({ completedAt }) => calendar.dayOf(completedAt))
    .map(({ key: day, total }) => ({ day, ...total }))
    .sort((a, b) => compare(b.day, a.day));
}

/** Weeks with at least one session, the latest first. */
export function totalsByWeek(records: FocusRecord[], calendar: Calendar): WeekTotal[] {
  return group(records, ({ completedAt }) => calendar.weekOf(calendar.dayOf(completedAt)))
    .map(({ key: week, total }) => ({ week, ...total }))
    .sort((a, b) => compare(b.week, a.week));
}

/** The longest first. The workspace may have been deleted since. */
export function totalsByWorkspace(records: FocusRecord[]): WorkspaceTotal[] {
  return group(records, ({ workspaceId }) => workspaceId)
    .map(({ key: workspaceId, total }) => ({ workspaceId, ...total }))
    .sort(byDuration);
}

/** The longest first. The task may have been archived or deleted since. */
export function totalsByTask(records: FocusRecord[]): TaskTotal[] {
  return group(records, ({ workspaceId, taskId }) => JSON.stringify([workspaceId, taskId ?? null]))
    .map(({ first: { workspaceId, taskId }, total }) => ({
      workspaceId,
      taskId: taskId ?? null,
      ...total,
    }))
    .sort(byDuration);
}

/** A session that got its task later is recorded again, and the later record counts. */
function uniqueSessions(records: FocusRecord[]): FocusRecord[] {
  return [
    ...new Map(records.map(record => [record.intervalId, record])).values(),
  ];
}

function group(records: FocusRecord[], keyOf: (record: FocusRecord) => string) {
  const groups = new Map<string, [FocusRecord, ...FocusRecord[]]>();

  for (const record of uniqueSessions(records)) {
    const key = keyOf(record);
    const members = groups.get(key);

    if (members) {
      members.push(record);
    }
    else {
      groups.set(key, [record]);
    }
  }

  return [...groups].map(([key, members]) => ({
    key,
    first: members[0],
    total: sum(members),
  }));
}

function sum(records: FocusRecord[]): Total {
  return {
    durationMs: records.reduce((total, { durationMs }) => total + durationMs, 0),
    sessions: records.length,
  };
}

function byDuration(a: Total, b: Total): number {
  return b.durationMs - a.durationMs;
}

function compare(a: string, b: string): number {
  return a < b
    ? -1
    : Number(a > b);
}
