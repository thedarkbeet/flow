import { describe, expect, it } from "vitest";

import type { FocusRecord, TimerCommand, TimerState } from "@/lib/timer/timer";

import { createIdleTimer, transition } from "@/lib/timer/timer";

import { createCalendar } from "./calendar";
import { totalOf, totalsByDay, totalsByTask, totalsByWeek, totalsByWorkspace } from "./totals";

const MINUTE = 60_000;
const MONDAY = 1;
const berlin = createCalendar("Europe/Berlin", MONDAY);

let count = 0;

function session(completedAt: string, minutes = 25, others: Partial<FocusRecord> = {}): FocusRecord {
  count += 1;

  return {
    intervalId: `session-${count}`,
    workspaceId: "home",
    durationMs: minutes * MINUTE,
    completedAt: Date.parse(completedAt),
    ...others,
  };
}

function total(minutes: number, sessions: number) {
  return { durationMs: minutes * MINUTE, sessions };
}

/** Runs the real timer and keeps what it records. */
function record(steps: [at: string, command: TimerCommand][]): FocusRecord[] {
  const credits: FocusRecord[] = [];
  let state: TimerState = createIdleTimer();

  for (const [at, command] of steps) {
    const result = transition(state, command, Date.parse(at));

    state = result.state;

    if (result.credit) {
      credits.push(result.credit);
    }
  }

  return credits;
}

function start(id: string, minutes = 25): TimerCommand {
  return {
    type: "start-focus",
    id,
    durationMs: minutes * MINUTE,
    workspaceId: "home",
  };
}

describe("totals of nothing", () => {
  it("are empty", () => {
    expect(totalOf([])).toEqual(total(0, 0));
    expect(totalsByDay([], berlin)).toEqual([]);
    expect(totalsByWeek([], berlin)).toEqual([]);
    expect(totalsByTask([])).toEqual([]);
    expect(totalsByWorkspace([])).toEqual([]);
  });
});

describe("totalsByDay", () => {
  it("adds up each day and puts the latest first", () => {
    expect(totalsByDay([
      session("2026-12-25T10:00:00Z", 25),
      session("2026-12-27T10:00:00Z", 50),
      session("2026-12-25T11:00:00Z", 30),
    ], berlin)).toEqual([
      {
        day: "2026-12-27",
        ...total(50, 1),
      },
      {
        day: "2026-12-25",
        ...total(55, 2),
      },
    ]);
  });

  it("gives a session over midnight to the day when it ended", () => {
    // From 23:50 to 0:15 in Berlin.
    expect(totalsByDay([
      session("2026-12-26T23:15:00Z"),
    ], berlin)).toEqual([
      {
        day: "2026-12-27",
        ...total(25, 1),
      },
    ]);
  });

  it("uses the deadline of a session that is noticed after midnight (T10)", () => {
    const records = record([
      [
        "2026-12-26T22:34:00Z",
        start("late"),
      ],
      // It ended at 23:59 in Berlin.
      [
        "2026-12-27T07:00:00Z",
        { type: "reconcile" },
      ],
    ]);

    expect(totalsByDay(records, berlin)).toEqual([
      {
        day: "2026-12-26",
        ...total(25, 1),
      },
    ]);
  });

  it("splits the same sessions differently in another time zone", () => {
    const records = [
      session("2026-12-26T22:30:00Z"),
      session("2026-12-26T23:30:00Z"),
    ];

    expect(totalsByDay(records, berlin).map(({ day }) => day)).toEqual(["2026-12-27", "2026-12-26"]);
    expect(totalsByDay(records, createCalendar("America/New_York", MONDAY))).toEqual([
      {
        day: "2026-12-26",
        ...total(50, 2),
      },
    ]);
  });

  it("keeps both passes of a repeated hour in one day", () => {
    // Both end at 2:30 in Berlin, an hour apart.
    expect(totalsByDay([
      session("2026-10-25T00:30:00Z"),
      session("2026-10-25T01:30:00Z"),
    ], berlin)).toEqual([
      {
        day: "2026-10-25",
        ...total(50, 2),
      },
    ]);
  });

  it("counts the length of a session and not the clock when an hour is skipped", () => {
    // From 1:45 to 3:10 on the clock.
    const records = record([
      [
        "2026-03-29T00:45:00Z",
        start("spring"),
      ],
      [
        "2026-03-29T01:10:00Z",
        { type: "reconcile" },
      ],
    ]);

    expect(totalsByDay(records, berlin)).toEqual([
      {
        day: "2026-03-29",
        ...total(25, 1),
      },
    ]);
  });
});

describe("totalsByWeek", () => {
  it("separates Sunday from Monday at local midnight", () => {
    expect(totalsByWeek([
      // 23:59 on Sunday and 0:00 on Monday in Berlin.
      session("2026-12-20T22:59:00Z", 25),
      session("2026-12-20T23:00:00Z", 50),
      session("2026-12-27T22:59:00Z", 30),
    ], berlin)).toEqual([
      {
        week: "2026-12-21",
        ...total(80, 2),
      },
      {
        week: "2026-12-14",
        ...total(25, 1),
      },
    ]);
  });

  it("follows the first day of the week", () => {
    const records = [
      session("2026-12-26T12:00:00Z"),
      session("2026-12-27T12:00:00Z"),
    ];

    expect(totalsByWeek(records, berlin)).toHaveLength(1);
    expect(totalsByWeek(records, createCalendar("Europe/Berlin", 0)).map(({ week }) => week))
      .toEqual(["2026-12-27", "2026-12-20"]);
  });

  it("keeps a week together over a new year and a change of the clock", () => {
    expect(totalsByWeek([
      session("2026-12-31T12:00:00Z"),
      session("2027-01-01T12:00:00Z"),
      session("2026-03-23T12:00:00Z"),
      // 23:30 on Sunday, after the clock changed.
      session("2026-03-29T21:30:00Z"),
    ], berlin)).toEqual([
      {
        week: "2026-12-28",
        ...total(50, 2),
      },
      {
        week: "2026-03-23",
        ...total(50, 2),
      },
    ]);
  });
});

describe("totalsByTask and totalsByWorkspace", () => {
  const records = [
    session("2026-12-27T08:00:00Z", 25, { workspaceId: "coding", taskId: "lab" }),
    session("2026-12-27T09:00:00Z", 25, { workspaceId: "coding" }),
    session("2026-12-27T10:00:00Z", 50, { workspaceId: "coding", taskId: "lab" }),
    session("2026-12-27T11:00:00Z", 45, { workspaceId: "study" }),
    session("2026-12-27T12:00:00Z", 60, { workspaceId: "study", taskId: "chapter" }),
  ];

  it("counts sessions without a task for each workspace, and puts the longest first", () => {
    expect(totalsByTask(records)).toEqual([
      {
        workspaceId: "coding",
        taskId: "lab",
        ...total(75, 2),
      },
      {
        workspaceId: "study",
        taskId: "chapter",
        ...total(60, 1),
      },
      {
        workspaceId: "study",
        taskId: null,
        ...total(45, 1),
      },
      {
        workspaceId: "coding",
        taskId: null,
        ...total(25, 1),
      },
    ]);
  });

  it("adds up workspaces from the records alone, so a deleted one still counts", () => {
    expect(totalsByWorkspace(records)).toEqual([
      {
        workspaceId: "study",
        ...total(105, 2),
      },
      {
        workspaceId: "coding",
        ...total(100, 3),
      },
    ]);
  });
});

describe("what counts", () => {
  it("leaves out breaks and reset sessions", () => {
    const records = record([
      [
        "2026-12-27T08:00:00Z",
        start("done"),
      ],
      [
        "2026-12-27T08:25:00Z",
        {
          type: "start-break",
          intervalId: "done",
          id: "break",
          shortBreakMs: 5 * MINUTE,
          longBreakMs: 15 * MINUTE,
        },
      ],
      [
        "2026-12-27T08:30:00Z",
        { type: "reconcile" },
      ],
      [
        "2026-12-27T08:31:00Z",
        start("reset"),
      ],
      [
        "2026-12-27T08:50:00Z",
        { type: "reset", intervalId: "reset" },
      ],
      [
        "2026-12-27T10:00:00Z",
        { type: "reconcile" },
      ],
    ]);

    expect(totalOf(records)).toEqual(total(25, 1));
  });

  it("does not count paused time", () => {
    const records = record([
      [
        "2026-12-27T08:00:00Z",
        start("paused"),
      ],
      [
        "2026-12-27T08:10:00Z",
        { type: "pause", intervalId: "paused" },
      ],
      [
        "2026-12-27T09:10:00Z",
        { type: "resume", intervalId: "paused" },
      ],
      [
        "2026-12-27T09:25:00Z",
        { type: "reconcile" },
      ],
    ]);

    expect(totalOf(records)).toEqual(total(25, 1));
  });

  it("counts a repeated record once, with the task that it got later", () => {
    const first = session("2026-12-27T08:00:00Z");
    const records = [
      first,
      first,
      { ...first, taskId: "named" },
    ];

    expect(totalOf(records)).toEqual(total(25, 1));
    expect(totalsByDay(records, berlin)).toEqual([
      {
        day: "2026-12-27",
        ...total(25, 1),
      },
    ]);
    expect(totalsByWeek(records, berlin)).toEqual([
      {
        week: "2026-12-21",
        ...total(25, 1),
      },
    ]);
    expect(totalsByWorkspace(records)).toEqual([
      {
        workspaceId: "home",
        ...total(25, 1),
      },
    ]);
    expect(totalsByTask(records)).toEqual([
      {
        workspaceId: "home",
        taskId: "named",
        ...total(25, 1),
      },
    ]);
  });

  it("does not change the records", () => {
    const records = Object.freeze([
      session("2026-12-27T08:00:00Z"),
      session("2026-12-26T08:00:00Z"),
    ]) as FocusRecord[];

    totalsByDay(records, berlin);

    expect(records.map(({ completedAt }) => completedAt)).toEqual([
      Date.parse("2026-12-27T08:00:00Z"),
      Date.parse("2026-12-26T08:00:00Z"),
    ]);
  });
});
