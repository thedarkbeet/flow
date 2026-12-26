import type { Ref } from "react";

import type { TimerControls } from "@/hooks/use-timer";
import type { TimerState } from "@/lib/timer/timer";

import { Button } from "@/components/ui/button";
import { cyclePosition } from "@/lib/timer/describe";
import { formatWords } from "@/lib/timer/format";
import { focusCount, nextBreakKind } from "@/lib/timer/timer";
import { cn } from "@/lib/utils";

type TimerActionsProps = {
  controls: TimerControls;
  focusMode: boolean;
  primaryRef: Ref<HTMLButtonElement>;
  resetRef: Ref<HTMLButtonElement>;
  onReset: () => void;
};

type Action = {
  label: string;
  variant?: "default" | "break" | "secondary";
  onClick: () => void;
};

/**
 * The primary action keeps one button element in every state, so focus stays
 * on it while its label changes.
 */
export function TimerActions({ controls, focusMode, primaryRef, resetRef, onReset }: TimerActionsProps) {
  const { timer } = controls;
  const primary = primaryAction(controls);
  const resettable = isActive(timer) && timer.interval.kind === "focus";
  const completedFocus = timer.status === "completed" && timer.interval.kind === "focus";

  return (
    <div className={cn("flex", completedFocus && "max-sm:flex-col")}>
      <Button ref={primaryRef} size="action" variant={primary.variant} className={completedFocus ? "sm:flex-1" : "flex-1"} onClick={primary.onClick}>
        {primary.label}
      </Button>
      {resettable && (
        // Focus takes Reset away, and Pause grows into its space.
        <div
          data-shown={!focusMode}
          className="ml-3 grid grid-cols-[1fr] transition-[grid-template-columns,margin,opacity,visibility] duration-200 ease-flow data-[shown=false]:invisible data-[shown=false]:ml-0 data-[shown=false]:grid-cols-[0fr] data-[shown=false]:opacity-0"
        >
          <div className="min-w-0">
            <Button ref={resetRef} size="action" variant="secondary" onClick={onReset}>Reset</Button>
          </div>
        </div>
      )}
      {isActive(timer) && timer.interval.kind !== "focus" && (
        <Button size="action" variant="secondary" className="ml-3 flex-1" onClick={controls.reset}>End break</Button>
      )}
      {completedFocus && (
        <Button size="action" variant="secondary" className="max-sm:mt-3 sm:ml-3" onClick={controls.skipBreak}>
          Skip break
        </Button>
      )}
    </div>
  );
}

type ResetConfirmationProps = {
  elapsedSeconds: number;
  keepRef: Ref<HTMLButtonElement>;
  onKeep: () => void;
  onReset: () => void;
};

export function ResetConfirmation({ elapsedSeconds, keepRef, onKeep, onReset }: ResetConfirmationProps) {
  const elapsed = elapsedSeconds < 60
    ? formatWords(elapsedSeconds)
    : formatWords(elapsedSeconds - elapsedSeconds % 60);

  return (
    <div
      role="alertdialog"
      aria-labelledby="reset-title"
      aria-describedby="reset-detail"
      className="flex flex-col gap-3.5 rounded-md border bg-secondary p-4"
    >
      <div>
        <p id="reset-title" className="font-semibold">Reset this session?</p>
        <p id="reset-detail">{`The ${elapsed} so far will not be counted.`}</p>
      </div>
      <div className="flex gap-3">
        <Button ref={keepRef} className="flex-1" onClick={onKeep}>Keep going</Button>
        <Button variant="secondary" onClick={onReset}>Reset</Button>
      </div>
    </div>
  );
}

/** What the main button does now. Zen offers the same action. */
export function primaryAction({ timer, owner, ...send }: TimerControls): Action {
  if (timer.status === "idle") {
    return { label: "Start", onClick: send.startFocus };
  }

  if (timer.status === "running") {
    return {
      label: "Pause",
      variant: timer.interval.kind === "focus"
        ? "default"
        : "secondary",
      onClick: send.pause,
    };
  }

  if (timer.status === "paused") {
    return {
      label: "Resume",
      variant: timer.interval.kind === "focus"
        ? "default"
        : "break",
      onClick: send.resume,
    };
  }

  if (timer.interval.kind !== "focus") {
    return { label: `Start session ${cyclePosition(timer, owner.id).done + 1}`, onClick: send.startFocus };
  }

  const breakMs = nextBreakKind(focusCount(timer, owner.id)) === "long-break"
    ? owner.durations.longBreak
    : owner.durations.shortBreak;

  return { label: `Start ${breakMs / 60_000} min break`, variant: "break", onClick: send.startBreak };
}

function isActive(timer: TimerState): timer is Extract<TimerState, { status: "running" | "paused" }> {
  return timer.status === "running" || timer.status === "paused";
}
