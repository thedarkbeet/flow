"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Dock } from "./dock";
import { TimerWindow } from "./timer-window";
import { windowSurface } from "./window";

// The timer does not run until M2, so it shows the default focus duration.
const IDLE_TIME = "25:00";
const IDLE_TIME_LABEL = "25 minutes, not started";

export function Workspace() {
  const [focusMode, setFocusMode] = useState(false);
  const [timerHidden, setTimerHidden] = useState(false);
  const [timerCollapsed, setTimerCollapsed] = useState(false);
  const [intention, setIntention] = useState("");

  const titleRef = useRef<HTMLHeadingElement>(null);
  const collapseButtonRef = useRef<HTMLButtonElement>(null);
  const timerButtonRef = useRef<HTMLButtonElement>(null);
  const focusButtonRef = useRef<HTMLButtonElement>(null);
  const exitButtonRef = useRef<HTMLButtonElement>(null);

  // Each change below removes the control that caused it, so the new state is
  // applied first and focus then moves to a control that is still visible.
  function enterFocus() {
    flushSync(() => setFocusMode(true));
    exitButtonRef.current?.focus();
  }

  function exitFocus() {
    flushSync(() => setFocusMode(false));
    focusButtonRef.current?.focus();
  }

  function hideTimer() {
    flushSync(() => setTimerHidden(true));
    timerButtonRef.current?.focus();
  }

  function toggleTimer() {
    if (!timerHidden) {
      hideTimer();
      return;
    }

    flushSync(() => setTimerHidden(false));
    (titleRef.current ?? collapseButtonRef.current)?.focus();
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || !focusMode) {
      return;
    }

    exitFocus();
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);

    window.addEventListener("keydown", listener);

    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <main className="relative h-dvh overflow-hidden">
      <h1 className="sr-only">Flow</h1>
      <TimerWindow
        shown={focusMode || !timerHidden}
        collapsed={timerCollapsed}
        focusMode={focusMode}
        time={IDLE_TIME}
        timeLabel={IDLE_TIME_LABEL}
        intention={intention}
        titleRef={titleRef}
        collapseButtonRef={collapseButtonRef}
        onIntentionChange={setIntention}
        onToggleCollapsed={() => setTimerCollapsed(!timerCollapsed)}
        onHide={hideTimer}
      />
      <div
        data-shown={focusMode}
        className={cn(
          windowSurface,
          "presence absolute right-(--edge-x) flex p-1.25 max-sm:bottom-(--edge-bottom) max-sm:left-(--edge-x) sm:top-(--edge-top)",
        )}
      >
        <Button ref={exitButtonRef} variant="ghost" size="dock" className="max-sm:flex-1 sm:h-11" onClick={exitFocus}>
          Exit focus
        </Button>
      </div>
      <Dock
        shown={!focusMode}
        time={IDLE_TIME}
        timerShown={!timerHidden}
        timerButtonRef={timerButtonRef}
        focusButtonRef={focusButtonRef}
        onToggleTimer={toggleTimer}
        onEnterFocus={enterFocus}
      />
    </main>
  );
}
