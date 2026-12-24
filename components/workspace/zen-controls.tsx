import type { Ref } from "react";

import { Coffee } from "lucide-react";
import { useEffect, useState } from "react";

import type { TimerControls } from "@/hooks/use-timer";

import { Button } from "@/components/ui/button";
import { useRemainingSeconds } from "@/hooks/use-remaining-seconds";
import { describeCompletion, describeTime } from "@/lib/timer/describe";
import { formatClock } from "@/lib/timer/format";
import { cn } from "@/lib/utils";

import { primaryAction } from "./timer-actions";
import { collapsedDetail } from "./timer-window";
import { windowSurface } from "./window";

/** Longer than the fade. */
const LEAVING_MS = 200;

type ZenControlsProps = {
  ref: Ref<HTMLDivElement>;
  controls: TimerControls;
  active: boolean;
  visible: boolean;
  onExit: () => void;
};

export function ZenControls({ ref, controls, active, visible, onExit }: ZenControlsProps) {
  const [present, setPresent] = useState(active);

  if (active && !present) {
    setPresent(true);
  }

  useEffect(() => {
    if (!active) {
      const timeout = setTimeout(setPresent, LEAVING_MS, false);

      return () => clearTimeout(timeout);
    }
  }, [active]);

  if (!present) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-x-(--edge-x) bottom-(--edge-bottom) flex justify-center">
      <div
        ref={ref}
        role="group"
        aria-label="Zen controls"
        data-shown={visible}
        className={cn(
          windowSurface,
          "presence pointer-events-auto flex max-w-full items-center gap-4.5 py-1.25 pr-1.25 pl-5.5 starting:opacity-0",
          "max-sm:w-full max-sm:flex-col max-sm:items-stretch max-sm:gap-2.5 max-sm:px-3 max-sm:pt-2.5 max-sm:pb-3",
        )}
      >
        <ZenTimer controls={controls} />
        <ZenActions controls={controls} onExit={onExit} />
      </div>
    </div>
  );
}

function ZenTimer({ controls }: { controls: TimerControls }) {
  const { timer, settings, problem } = controls;
  const remaining = useRemainingSeconds(timer);
  const seconds = timer.status === "idle"
    ? settings.durations.focus / 1000
    : remaining;

  if (timer.status === "completed") {
    const { title, detail } = describeCompletion(timer, problem === null);

    return (
      <div className="flex min-w-0 items-center gap-4.5 max-sm:flex-col max-sm:items-start max-sm:gap-0 max-sm:px-2">
        <span className="text-[26px] whitespace-nowrap max-sm:leading-10">{title}</span>
        <span className="text-muted-foreground">{detail}</span>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-4.5 max-sm:gap-3.5 max-sm:px-2">
      {timer.status !== "idle" && timer.interval.kind !== "focus" && (
        <Coffee aria-hidden="true" className="size-5.5 shrink-0 text-break-text" />
      )}
      <span role="timer" aria-label={describeTime(timer, seconds)} className="text-[26px]/12 tabular-nums max-sm:leading-10">
        {formatClock(seconds)}
      </span>
      <span className="truncate text-muted-foreground empty:hidden">{collapsedDetail(controls)}</span>
    </div>
  );
}

function ZenActions({ controls, onExit }: { controls: TimerControls; onExit: () => void }) {
  const primary = primaryAction(controls);

  return (
    <div className="flex shrink-0 gap-1.5 max-sm:gap-3">
      {!controls.readOnly && (
        <Button variant={primary.variant} className="max-sm:flex-1 max-sm:px-3" onClick={primary.onClick}>{primary.label}</Button>
      )}
      <Button variant="secondary" className="max-sm:flex-1 max-sm:px-3" onClick={onExit}>Exit Zen</Button>
    </div>
  );
}
