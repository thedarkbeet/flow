"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { useTimer } from "@/hooks/use-timer";
import { remainingMs } from "@/lib/timer/timer";
import { cn } from "@/lib/utils";

import { Dock } from "./dock";
import { TimerStatus } from "./timer-status";
import { TimerWindow } from "./timer-window";
import { windowSurface } from "./window";

export function Workspace() {
  const controls = useTimer();
  const { timer } = controls;

  const [focusMode, setFocusMode] = useState(false);
  const [timerHidden, setTimerHidden] = useState(false);
  const [timerCollapsed, setTimerCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [intention, setIntention] = useState("");

  const titleRef = useRef<HTMLHeadingElement>(null);
  const collapseButtonRef = useRef<HTMLButtonElement>(null);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const resetButtonRef = useRef<HTMLButtonElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);
  const timerButtonRef = useRef<HTMLButtonElement>(null);
  const focusButtonRef = useRef<HTMLButtonElement>(null);
  const exitButtonRef = useRef<HTMLButtonElement>(null);

  // The question belongs to one session and goes away when that session ends.
  const confirmingReset = (timer.status === "running" || timer.status === "paused")
    && timer.interval.id === resettingId;
  const timerOpen = !timerHidden && !timerCollapsed;

  // Each change below removes the control that caused it, so the new state is
  // applied first and focus then moves to a control that is still visible.
  function enterFocus() {
    flushSync(() => {
      setFocusMode(true);
      setResettingId(null);
    });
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

  function askReset() {
    if (timer.status !== "running" && timer.status !== "paused") {
      return;
    }

    // Nothing is lost in the first second, so there is nothing to confirm.
    if (timer.interval.durationMs - remainingMs(timer, Date.now()) < 1000) {
      controls.reset();
      return;
    }

    flushSync(() => setResettingId(timer.interval.id));
    keepButtonRef.current?.focus();
  }

  function cancelReset() {
    flushSync(() => setResettingId(null));
    resetButtonRef.current?.focus();
  }

  function closeSettings() {
    flushSync(() => setSettingsOpen(false));
    settingsButtonRef.current?.focus();
  }

  // Escape closes one thing at a time.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) {
      return;
    }

    if (confirmingReset && timerOpen) {
      cancelReset();
    }
    else if (settingsOpen && timerOpen && !focusMode) {
      closeSettings();
    }
    else if (focusMode) {
      exitFocus();
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);

    window.addEventListener("keydown", listener);

    return () => window.removeEventListener("keydown", listener);
  }, []);

  return (
    <main className="relative h-dvh overflow-hidden">
      <h1 className="sr-only">Flow</h1>
      <TimerStatus timer={timer} />
      <TimerWindow
        controls={controls}
        shown={focusMode || !timerHidden}
        collapsed={timerCollapsed}
        focusMode={focusMode}
        settingsOpen={settingsOpen}
        confirmingReset={confirmingReset}
        intention={intention}
        titleRef={titleRef}
        collapseButtonRef={collapseButtonRef}
        settingsButtonRef={settingsButtonRef}
        resetButtonRef={resetButtonRef}
        keepButtonRef={keepButtonRef}
        onIntentionChange={setIntention}
        onToggleCollapsed={() => setTimerCollapsed(!timerCollapsed)}
        onToggleSettings={() => setSettingsOpen(!settingsOpen)}
        onHide={hideTimer}
        onAskReset={askReset}
        onCancelReset={cancelReset}
        onReset={controls.reset}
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
        controls={controls}
        timerShown={!timerHidden}
        timerButtonRef={timerButtonRef}
        focusButtonRef={focusButtonRef}
        onToggleTimer={toggleTimer}
        onEnterFocus={enterFocus}
      />
    </main>
  );
}
