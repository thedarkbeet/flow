import { Pause } from "lucide-react";

import type { TimerState } from "@/lib/timer/timer";

import { cyclePosition } from "@/lib/timer/describe";
import { cn } from "@/lib/utils";

type TimerProgressProps = {
  timer: Exclude<TimerState, { status: "idle" }>;
  seconds: number;
  /** The cycle of sessions belongs to it. */
  workspaceId: string;
};

export function TimerProgress({ timer, seconds, workspaceId }: TimerProgressProps) {
  const { done, total } = cyclePosition(timer, workspaceId);
  const paused = timer.status === "paused";
  const elapsed = 1 - seconds * 1000 / timer.interval.durationMs;

  // A break shows its own progress. Its end returns to the cycle of sessions.
  const showsBreak = timer.interval.kind !== "focus" && timer.status !== "completed";
  const segments = showsBreak
    ? [elapsed]
    : Array.from({ length: total }, (_, index) => {
        if (index < done) {
          return 1;
        }

        return index === done && timer.status !== "completed"
          ? elapsed
          : 0;
      });

  return (
    <div className={cn("flex items-center gap-4", (!showsBreak || paused) && "h-6")}>
      <div aria-hidden="true" className="flex flex-1 gap-1.5">
        {segments.map((filled, index) => (
          <span key={index} className="h-1.25 flex-1 overflow-hidden rounded-full bg-track">
            <span
              className={cn(
                "block h-full",
                showsBreak ? "bg-break" : "bg-primary",
                paused && "bg-muted-foreground",
              )}
              style={{ width: `${filled * 100}%` }}
            />
          </span>
        ))}
      </div>
      {paused && (
        <span className="flex items-center gap-1.5 text-[15px]/6 font-semibold">
          <Pause aria-hidden="true" className="size-4" />
          Paused
        </span>
      )}
      {!paused && !showsBreak && (
        <span className="text-[15px]/6 text-muted-foreground">
          {timer.status === "completed"
            ? `${done} of ${total} done`
            : `Session ${done + 1} of ${total}`}
        </span>
      )}
    </div>
  );
}
