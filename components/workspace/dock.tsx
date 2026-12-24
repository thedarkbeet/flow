import type { Ref } from "react";

import type { TimerControls } from "@/hooks/use-timer";

import { Button } from "@/components/ui/button";
import { useRemainingSeconds } from "@/hooks/use-remaining-seconds";
import { formatClock } from "@/lib/timer/format";
import { cn } from "@/lib/utils";

import { windowSurface } from "./window";

type DockProps = {
  shown: boolean;
  controls: TimerControls;
  sceneShown: boolean;
  soundsShown: boolean;
  /** Sound is on, also when its window is closed. */
  soundsPlaying: boolean;
  timerShown: boolean;
  sceneButtonRef: Ref<HTMLButtonElement>;
  soundsButtonRef: Ref<HTMLButtonElement>;
  timerButtonRef: Ref<HTMLButtonElement>;
  focusButtonRef: Ref<HTMLButtonElement>;
  zenButtonRef: Ref<HTMLButtonElement>;
  onToggleScene: () => void;
  onToggleSounds: () => void;
  onToggleTimer: () => void;
  onEnterFocus: () => void;
  onEnterZen: () => void;
};

export function Dock({
  shown,
  controls,
  sceneShown,
  soundsShown,
  soundsPlaying,
  timerShown,
  sceneButtonRef,
  soundsButtonRef,
  timerButtonRef,
  focusButtonRef,
  zenButtonRef,
  onToggleScene,
  onToggleSounds,
  onToggleTimer,
  onEnterFocus,
  onEnterZen,
}: DockProps) {
  return (
    <nav
      aria-label="Workspace"
      data-shown={shown}
      data-tool={sceneShown || soundsShown}
      className={cn(
        windowSurface,
        "dock presence absolute bottom-(--edge-bottom) left-(--edge-x) flex items-center gap-1 p-1.25 max-sm:right-(--edge-x)",
        // On a phone an open sheet takes its place.
        (sceneShown || soundsShown) && "max-sm:invisible",
      )}
    >
      {/* A tab that only shows the timer does not offer Scene and Sounds. */}
      {!controls.readOnly && (
        <Button
          ref={sceneButtonRef}
          variant="ghost"
          size="dock"
          aria-pressed={sceneShown}
          className="aria-pressed:bg-secondary max-sm:flex-1"
          onClick={onToggleScene}
        >
          Scene
          {sceneShown && <DockMark />}
        </Button>
      )}
      {!controls.readOnly && (
        <Button
          ref={soundsButtonRef}
          variant="ghost"
          size="dock"
          aria-pressed={soundsShown}
          className="aria-pressed:bg-secondary max-sm:flex-1"
          onClick={onToggleSounds}
        >
          Sounds
          {soundsShown && <DockMark />}
          {soundsPlaying && !soundsShown && <span className="dock-extra ml-1.5 text-ring max-sm:sr-only">On</span>}
        </Button>
      )}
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
          ? <DockMark />
          : <DockTime controls={controls} />}
      </Button>
      <span aria-hidden="true" className="mx-1 h-6 w-px bg-border max-sm:hidden" />
      <Button ref={focusButtonRef} variant="ghost" size="dock" className="max-sm:flex-1" onClick={onEnterFocus}>
        Focus
      </Button>
      <Button ref={zenButtonRef} variant="ghost" size="dock" className="max-sm:flex-1" onClick={onEnterZen}>
        Zen
      </Button>
    </nav>
  );
}

/** Marks a window that is open. */
function DockMark() {
  return <span aria-hidden="true" className="absolute inset-x-(--dock-padding,1.125rem) bottom-1.5 h-0.75 rounded-full bg-primary" />;
}

function DockTime({ controls: { timer, settings } }: { controls: TimerControls }) {
  const seconds = useRemainingSeconds(timer);
  const time = formatClock(timer.status === "idle"
    ? settings.durations.focus / 1000
    : seconds);

  return (
    <span className="dock-time ml-1.5 text-ring tabular-nums">
      {timer.status === "completed"
        ? "Done"
        : time}
    </span>
  );
}
