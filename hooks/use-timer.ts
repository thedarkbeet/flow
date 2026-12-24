import { useEffect, useState } from "react";

import type { Durations } from "@/lib/timer/durations";
import type { TimerCommand } from "@/lib/timer/timer";

import { DEFAULT_DURATIONS } from "@/lib/timer/durations";
import { createIdleTimer, transition } from "@/lib/timer/timer";

import { onEverySecond } from "./use-remaining-seconds";

// Reusable workspaces arrive in M6. Until then every interval belongs to this one.
const DEFAULT_WORKSPACE_ID = "default";

export function useTimer() {
  const [timer, setTimer] = useState(() => createIdleTimer());
  const [durations, setDurations] = useState(DEFAULT_DURATIONS);

  function send(command: TimerCommand) {
    const now = Date.now();

    setTimer(current => transition(current, command, now).state);
  }

  useEffect(
    () => onEverySecond(timer, () => {
      const now = Date.now();

      setTimer(current => transition(current, { type: "reconcile" }, now).state);
    }),
    [timer],
  );

  const intervalId = timer.status === "idle"
    ? ""
    : timer.interval.id;

  return {
    timer,
    durations,
    setDuration: (key: keyof Durations, value: number) => setDurations({ ...durations, [key]: value }),
    startFocus: () => send({
      type: "start-focus",
      id: createId(),
      durationMs: durations.focus,
      workspaceId: DEFAULT_WORKSPACE_ID,
    }),
    startBreak: () => send({
      type: "start-break",
      intervalId,
      id: createId(),
      shortBreakMs: durations.shortBreak,
      longBreakMs: durations.longBreak,
    }),
    skipBreak: () => send({ type: "skip-break", intervalId }),
    pause: () => send({ type: "pause", intervalId }),
    resume: () => send({ type: "resume", intervalId }),
    reset: () => send({ type: "reset", intervalId }),
  };
}

export type TimerControls = ReturnType<typeof useTimer>;

/** Works without a secure context, unlike crypto.randomUUID. */
function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));

  return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}
