import { describe, expect, it } from "vitest";

import type { TimerCommand, TimerState } from "./timer";

import { createIdleTimer, displayedSeconds, remainingMs, transition } from "./timer";

const MINUTE = 60_000;
const at = (hours: number, minutes: number) => Date.UTC(2026, 11, 24, hours, minutes);

const breaks = { shortBreakMs: 5 * MINUTE, longBreakMs: 15 * MINUTE };

function startFocus(id: string): TimerCommand {
  return {
    type: "start-focus",
    id,
    durationMs: 25 * MINUTE,
    workspaceId: "default",
  };
}

/** Applies commands in order and collects every credited focus session. */
function run(state: TimerState, steps: [now: number, command: TimerCommand][]) {
  const credits: string[] = [];

  for (const [now, command] of steps) {
    const result = transition(state, command, now);

    state = result.state;

    if (result.credit) {
      credits.push(result.credit.intervalId);
    }
  }

  return { state, credits };
}

describe("t01: pause and resume", () => {
  const started = transition(createIdleTimer(), startFocus("a"), at(10, 0)).state;
  const paused = transition(started, { type: "pause", intervalId: "a" }, at(10, 7)).state;
  const resumed = transition(paused, { type: "resume", intervalId: "a" }, at(10, 12)).state;

  it("keeps 18 minutes for as long as the pause lasts", () => {
    expect(paused).toMatchObject({ status: "paused", remainingMs: 18 * MINUTE });
    expect(remainingMs(paused, at(10, 7))).toBe(18 * MINUTE);
    expect(remainingMs(paused, at(10, 12))).toBe(18 * MINUTE);
  });

  it("is due at 10:30 and keeps its ID", () => {
    expect(resumed).toMatchObject({
      status: "running",
      deadline: at(10, 30),
      interval: { id: "a" },
    });
  });
});

describe("t02: expiry", () => {
  const started = transition(createIdleTimer(), startFocus("a"), at(10, 0)).state;
  const deadline = at(10, 25);

  it("still runs and shows 00:01 one millisecond before the deadline", () => {
    const { state, credit } = transition(started, { type: "reconcile" }, deadline - 1);

    expect(state).toBe(started);
    expect(credit).toBeNull();
    expect(displayedSeconds(remainingMs(state, deadline - 1))).toBe(1);
  });

  it("completes exactly at the deadline and shows 00:00", () => {
    const { state, credit } = transition(started, { type: "reconcile" }, deadline);

    expect(state).toMatchObject({
      status: "completed",
      completedAt: deadline,
      focusCounts: { default: 1 },
    });
    expect(credit).toEqual({
      intervalId: "a",
      workspaceId: "default",
      durationMs: 25 * MINUTE,
      completedAt: deadline,
    });
    expect(displayedSeconds(remainingMs(state, deadline))).toBe(0);
  });

  it("completes only once", () => {
    const { state, credits } = run(started, [
      [
        deadline,
        { type: "reconcile" },
      ],
      [
        deadline + 1,
        { type: "reconcile" },
      ],
      [
        deadline + 60 * MINUTE,
        { type: "reconcile" },
      ],
    ]);

    expect(credits).toEqual(["a"]);
    expect(state).toMatchObject({
      status: "completed",
      completedAt: deadline,
      focusCounts: { default: 1 },
    });
  });
});

describe("t04: sleep", () => {
  it("credits the one session that was started, at its deadline, and invents no breaks", () => {
    const { state, credits } = run(createIdleTimer(), [
      [
        at(10, 0),
        startFocus("a"),
      ],
      [
        at(13, 0),
        { type: "reconcile" },
      ],
    ]);

    expect(credits).toEqual(["a"]);
    expect(state).toMatchObject({
      status: "completed",
      interval: { id: "a", kind: "focus" },
      completedAt: at(10, 25),
      focusCounts: { default: 1 },
    });
  });
});

describe("t05: long break", () => {
  it("comes only after the fourth completed focus, whatever was reset in between", () => {
    let state = createIdleTimer();
    let now = at(8, 0);
    const kinds: string[] = [];

    for (const id of ["1", "2", "3", "4", "5"]) {
      // An abandoned session before each completed one.
      state = run(state, [
        [
          now,
          startFocus(`${id}-abandoned`),
        ],
        [
          now + 10 * MINUTE,
          { type: "reset", intervalId: `${id}-abandoned` },
        ],
        [
          now + 10 * MINUTE,
          startFocus(id),
        ],
        [
          now + 35 * MINUTE,
          { type: "reconcile" },
        ],
        [
          now + 35 * MINUTE,
          {
            type: "start-break",
            intervalId: id,
            id: `${id}-break`,
            ...breaks,
          },
        ],
      ]).state;

      kinds.push(state.status === "running"
        ? state.interval.kind
        : state.status);
      state = transition(state, { type: "reset", intervalId: `${id}-break` }, now + 36 * MINUTE).state;
      now += 40 * MINUTE;
    }

    expect(kinds).toEqual([
      "short-break",
      "short-break",
      "short-break",
      "long-break",
      "short-break",
    ]);
    expect(state.focusCounts).toEqual({ default: 5 });
  });
});

it("counts the sessions of each workspace on its own", () => {
  let state = createIdleTimer({ default: 3, study: 1 });

  for (const [id, workspaceId, kind] of [
    ["a", "study", "short-break"],
    ["b", "default", "long-break"],
  ] as const) {
    state = transition(state, {
      ...startFocus(id),
      workspaceId,
    } as TimerCommand, at(10, 0)).state;
    state = transition(state, {
      type: "start-break",
      intervalId: id,
      id: `${id}-break`,
      ...breaks,
    }, at(10, 30)).state;

    expect(state).toMatchObject({
      interval: { kind, workspaceId },
    });
    state = transition(state, { type: "reset", intervalId: `${id}-break` }, at(10, 31)).state;
  }

  expect(state.focusCounts).toEqual({ default: 4, study: 2 });
});

describe("other transitions", () => {
  const running = transition(createIdleTimer(), startFocus("a"), at(10, 0)).state;
  const paused = transition(running, { type: "pause", intervalId: "a" }, at(10, 7)).state;
  const completed = transition(running, { type: "reconcile" }, at(10, 25)).state;
  const onBreak = transition(completed, {
    type: "start-break",
    intervalId: "a",
    id: "b",
    ...breaks,
  }, at(10, 30)).state;
  const breakDone = transition(onBreak, { type: "reconcile" }, at(10, 35)).state;

  it("resets running and paused sessions to idle without credit", () => {
    for (const state of [running, paused]) {
      expect(transition(state, { type: "reset", intervalId: "a" }, at(10, 8)))
        .toEqual({
          state: createIdleTimer(),
          credit: null,
        });
    }
  });

  it("completes a break without focus credit and then starts a fresh focus", () => {
    expect(onBreak).toMatchObject({
      status: "running",
      deadline: at(10, 35),
      interval: { id: "b", kind: "short-break" },
    });
    expect(breakDone).toMatchObject({
      status: "completed",
      interval: { id: "b" },
      focusCounts: { default: 1 },
    });
    expect(transition(onBreak, { type: "reconcile" }, at(10, 35)).credit).toBeNull();
    expect(transition(breakDone, startFocus("c"), at(10, 40)).state)
      .toMatchObject({
        status: "running",
        interval: { id: "c", kind: "focus" },
        deadline: at(11, 5),
      });
  });

  it("skips a break by returning to idle and keeping the count", () => {
    expect(transition(completed, { type: "skip-break", intervalId: "a" }, at(10, 26)))
      .toEqual({
        state: createIdleTimer({ default: 1 }),
        credit: null,
      });
  });

  it("settles an expired session before handling a late command", () => {
    for (const type of ["pause", "reset"] as const) {
      const { state, credit } = transition(running, { type, intervalId: "a" }, at(10, 26));

      expect(state).toEqual(completed);
      expect(credit?.intervalId).toBe("a");
    }
  });

  it("keeps the credit when a late command also moves on from the completed session", () => {
    const { state, credit } = transition(running, {
      type: "start-break",
      intervalId: "a",
      id: "b",
      ...breaks,
    }, at(10, 26));

    expect(state).toMatchObject({
      status: "running",
      interval: { id: "b" },
    });
    expect(credit?.intervalId).toBe("a");
  });

  it("ignores commands that do not fit the state", () => {
    const invalid: [TimerState, TimerCommand][] = [
      [
        createIdleTimer(),
        { type: "pause", intervalId: "a" },
      ],
      [
        createIdleTimer(),
        { type: "resume", intervalId: "a" },
      ],
      [
        createIdleTimer(),
        {
          type: "start-break",
          intervalId: "a",
          id: "b",
          ...breaks,
        },
      ],
      [
        running,
        startFocus("c"),
      ],
      [
        running,
        { type: "resume", intervalId: "a" },
      ],
      [
        paused,
        { type: "pause", intervalId: "a" },
      ],
      [
        paused,
        startFocus("c"),
      ],
      [
        completed,
        { type: "reset", intervalId: "a" },
      ],
      [
        completed,
        { type: "resume", intervalId: "a" },
      ],
      [
        completed,
        startFocus("c"),
      ],
      [
        breakDone,
        {
          type: "start-break",
          intervalId: "b",
          id: "c",
          ...breaks,
        },
      ],
    ];

    for (const [state, command] of invalid) {
      expect(transition(state, command, at(10, 8)).state).toBe(state);
    }
  });

  it("ignores commands meant for another interval", () => {
    expect(transition(running, { type: "pause", intervalId: "old" }, at(10, 8)).state).toBe(running);
    expect(transition(paused, { type: "resume", intervalId: "old" }, at(10, 8)).state).toBe(paused);
    expect(transition(running, { type: "reset", intervalId: "old" }, at(10, 8)).state).toBe(running);
  });

  it("never shows more than the full duration after the clock is set back", () => {
    expect(remainingMs(running, at(9, 0))).toBe(25 * MINUTE);
  });
});
