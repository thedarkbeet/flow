import type { Ref } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { windowSurface } from "./window";

type DockProps = {
  shown: boolean;
  time: string;
  timerShown: boolean;
  timerButtonRef: Ref<HTMLButtonElement>;
  focusButtonRef: Ref<HTMLButtonElement>;
  onToggleTimer: () => void;
  onEnterFocus: () => void;
};

export function Dock({
  shown,
  time,
  timerShown,
  timerButtonRef,
  focusButtonRef,
  onToggleTimer,
  onEnterFocus,
}: DockProps) {
  return (
    <nav
      aria-label="Workspace"
      data-shown={shown}
      className={cn(
        windowSurface,
        "presence absolute bottom-(--edge-bottom) left-(--edge-x) flex items-center gap-1 p-1.25 max-sm:right-(--edge-x)",
      )}
    >
      {/* On a phone the timer collapses but does not hide. */}
      <Button
        ref={timerButtonRef}
        variant="ghost"
        size="dock"
        aria-pressed={timerShown}
        className="aria-pressed:bg-secondary max-sm:hidden"
        onClick={onToggleTimer}
      >
        Timer
        {timerShown
          ? <span aria-hidden="true" className="absolute inset-x-4.5 bottom-1.5 h-0.75 rounded-full bg-primary" />
          : <span className="ml-1.5 text-ring tabular-nums">{time}</span>}
      </Button>
      <span aria-hidden="true" className="mx-1 h-6 w-px bg-border max-sm:hidden" />
      <Button ref={focusButtonRef} variant="ghost" size="dock" className="max-sm:flex-1" onClick={onEnterFocus}>
        Focus
      </Button>
    </nav>
  );
}
