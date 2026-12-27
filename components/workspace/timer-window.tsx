import type { FocusEvent, Ref } from "react";

import { ChevronDown, ChevronUp, Coffee, Copy, Pause, Play, Settings2, TriangleAlert, X } from "lucide-react";
import { useEffect, useRef } from "react";

import type { TimerControls } from "@/hooks/use-timer";
import type { WindowMove } from "@/hooks/use-windows";

import { Button } from "@/components/ui/button";
import { useRemainingSeconds } from "@/hooks/use-remaining-seconds";
import { describeCompletion, describeTime, INTERVAL_NAMES } from "@/lib/timer/describe";
import { formatClock, formatWords } from "@/lib/timer/format";
import { cn } from "@/lib/utils";

import { ResetConfirmation, TimerActions } from "./timer-actions";
import { TimerProgress } from "./timer-progress";
import { TimerSettings } from "./timer-settings";
import { TimerTask } from "./timer-task";
import { titleRow, windowSurface } from "./window";
import { WindowHandle } from "./window-handle";

const SETTINGS_ID = "timer-settings";

type TimerWindowProps = {
  controls: TimerControls;
  ref: Ref<HTMLElement>;
  shown: boolean;
  zen: boolean;
  collapsed: boolean;
  focusMode: boolean;
  settingsOpen: boolean;
  confirmingReset: boolean;
  notSaved: boolean;
  titleRef: Ref<HTMLHeadingElement>;
  collapseButtonRef: Ref<HTMLButtonElement>;
  settingsButtonRef: Ref<HTMLButtonElement>;
  resetButtonRef: Ref<HTMLButtonElement>;
  keepButtonRef: Ref<HTMLButtonElement>;
  notSavedRef: Ref<HTMLButtonElement>;
  move: WindowMove;
  /** The window is in use, so it comes to the front. */
  onActivate: () => void;
  onToggleCollapsed: () => void;
  onToggleSettings: () => void;
  onHide: () => void;
  onShowNotice: () => void;
  onAskReset: () => void;
  onCancelReset: () => void;
  onReset: () => void;
  /** Back to the workspace of the session. */
  onGoBack: () => void;
};

export function TimerWindow({
  controls,
  ref,
  shown,
  zen,
  collapsed,
  focusMode,
  settingsOpen,
  confirmingReset,
  notSaved,
  titleRef,
  collapseButtonRef,
  settingsButtonRef,
  resetButtonRef,
  keepButtonRef,
  notSavedRef,
  move,
  onActivate,
  onToggleCollapsed,
  onToggleSettings,
  onHide,
  onShowNotice,
  onAskReset,
  onCancelReset,
  onReset,
  onGoBack,
}: TimerWindowProps) {
  const { loading, timer, settings: { durations }, workspace, owner, elsewhere, problem, readOnly } = controls;
  const remaining = useRemainingSeconds(timer);
  const seconds = timer.status === "idle"
    ? durations.focus / 1000
    : remaining;
  const time = formatClock(seconds);
  const timeLabel = describeTime(timer, seconds);
  const completion = timer.status === "completed"
    ? describeCompletion(timer, problem === null)
    : null;
  const breakName = timer.status !== "idle" && timer.interval.kind !== "focus" && !completion
    ? INTERVAL_NAMES[timer.interval.kind]
    : null;

  const { primaryRef, onFocus, onBlur } = useFocusRecovery();

  return (
    <section
      ref={ref}
      aria-label="Timer"
      data-window="timer"
      data-shown={shown}
      className={cn(
        windowSurface,
        "presence absolute top-(--edge-top) left-(--edge-x) flex max-h-[calc(100dvh-var(--edge-top)-var(--edge-bottom)-var(--dock-height)-14px)] flex-col",
        "max-sm:right-(--edge-x) sm:w-104 sm:data-[shown=false]:translate-y-2 ultrawide:w-134",
        // On a phone the timer collapses but does not hide.
        !zen && "max-sm:visible! max-sm:opacity-100!",
      )}
      onPointerDownCapture={onActivate}
      onFocusCapture={onActivate}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <div
        className={cn(
          titleRow,
          "relative z-10 flex shrink-0 items-center pr-1 transition-[height] duration-200 ease-flow",
          collapsed ? "h-13.5 gap-3 pl-5" : "h-12 pl-5 sm:pl-6",
        )}
        onPointerDown={move.onPointerDown}
        onDoubleClick={move.onDoubleClick}
      >
        <WindowHandle name="timer" move={move} />
        {collapsed
          ? (
              <>
                {breakName && <Coffee aria-hidden="true" className="size-5 shrink-0 text-break-text" />}
                {completion
                  ? <span className="text-[22px] whitespace-nowrap">{completion.title}</span>
                  : <span role="timer" aria-label={timeLabel} className="text-[22px] tabular-nums">{time}</span>}
                <span className="min-w-0 flex-1 truncate text-[15px] text-muted-foreground">
                  {collapsedDetail(controls)}
                </span>
              </>
            )
          : (
              <>
                <h2 ref={titleRef} tabIndex={-1} className="mr-auto rounded-sm text-[15px]/6 font-semibold">
                  Timer
                </h2>
                {notSaved && (
                  <Button ref={notSavedRef} variant="ghost" size="warning" onClick={onShowNotice}>
                    <TriangleAlert aria-hidden="true" />
                    Not saved
                  </Button>
                )}
                {!readOnly && (
                  <div data-shown={!focusMode} className="presence">
                    <Button
                      ref={settingsButtonRef}
                      variant="ghost"
                      size="icon"
                      aria-label="Timer settings"
                      aria-expanded={settingsOpen}
                      aria-controls={SETTINGS_ID}
                      onClick={onToggleSettings}
                    >
                      <Settings2 aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </>
            )}
        <div className="flex">
          {collapsed && !readOnly && timer.status === "running" && (
            <Button variant="ghost" size="icon" aria-label="Pause" onClick={controls.pause}>
              <Pause aria-hidden="true" />
            </Button>
          )}
          {collapsed && !readOnly && timer.status === "paused" && (
            <Button variant="ghost" size="icon" aria-label="Resume" onClick={controls.resume}>
              <Play aria-hidden="true" />
            </Button>
          )}
          <Button
            ref={collapseButtonRef}
            variant="ghost"
            size="icon"
            aria-label={collapsed ? "Expand timer" : "Collapse timer"}
            className={cn(
              "transition-[background-color,color,translate]",
              !collapsed && focusMode && "duration-200 sm:translate-x-11",
            )}
            onClick={onToggleCollapsed}
          >
            {collapsed
              ? <ChevronDown aria-hidden="true" />
              : <ChevronUp aria-hidden="true" />}
          </Button>
          {!collapsed && (
            <div data-shown={!focusMode} className="presence max-sm:hidden">
              <Button variant="ghost" size="icon" aria-label="Hide timer" onClick={onHide}>
                <X aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      </div>
      <div
        className={cn(
          "grid min-h-0 transition-[grid-template-rows,visibility] duration-200 ease-flow",
          collapsed ? "invisible grid-rows-[0fr]" : "grid-rows-[1fr]",
        )}
      >
        {/* The negative margin leaves room for the focus ring inside the scroll area. */}
        <div className="-mt-2 min-h-0 overflow-x-hidden overflow-y-auto">
          {loading
            ? <TimerSkeleton />
            : (
                <div className="flex flex-col gap-4 px-5 pt-2 pb-5 sm:gap-4.5 sm:px-6 sm:pt-3 sm:pb-6 ultrawide:gap-5.75 short:gap-3 short:pb-4">
                  {breakName && (
                    <p className="flex items-center gap-2.5 text-[19px]/6.75 font-medium text-break-text">
                      <Coffee aria-hidden="true" className="size-5.5" />
                      <span className="min-w-0 truncate">
                        {breakName}
                        {elsewhere && <span className="ml-2.5 text-[15px] font-normal text-muted-foreground">{`in ${owner.name}`}</span>}
                      </span>
                    </p>
                  )}
                  {!breakName && <TimerTask key={workspace.id} controls={controls} focusMode={focusMode} onGoBack={onGoBack} />}
                  {completion
                    ? (
                        <div className="flex h-25 flex-col justify-center gap-2 sm:h-29.25 ultrawide:h-38 short:h-22">
                          <p className="text-[46px]/13.5 font-light tracking-[-1px] whitespace-nowrap">{completion.title}</p>
                          <p className="text-muted-foreground">{completion.detail}</p>
                        </div>
                      )
                    : (
                        <div
                          role="timer"
                          aria-label={timeLabel}
                          className={cn(
                            "-ml-[0.05em] flex h-25 items-center overflow-y-clip font-light tracking-[-0.0515em] whitespace-nowrap tabular-nums sm:h-29.25 ultrawide:h-38 short:h-22",
                            seconds < 3600
                              ? "text-[clamp(72px,30vw,118px)] leading-[0.86] sm:text-[136px] ultrawide:text-[177px] short:text-[104px]"
                              : "text-[clamp(56px,22vw,86px)] leading-none sm:text-[98px] ultrawide:text-[128px] short:text-[86px]",
                          )}
                        >
                          {time}
                        </div>
                      )}
                  {timer.status !== "idle" && <TimerProgress timer={timer} seconds={seconds} workspaceId={owner.id} />}
                  {readOnly && <OtherTabNote />}
                  {!readOnly && (confirmingReset && timer.status !== "idle"
                    ? (
                        <ResetConfirmation
                          elapsedSeconds={timer.interval.durationMs / 1000 - seconds}
                          keepRef={keepButtonRef}
                          onKeep={onCancelReset}
                          onReset={onReset}
                        />
                      )
                    : (
                        <TimerActions
                          controls={controls}
                          focusMode={focusMode}
                          primaryRef={primaryRef}
                          resetRef={resetButtonRef}
                          onReset={onAskReset}
                        />
                      ))}
                  {settingsOpen && !focusMode && !readOnly && (
                    <TimerSettings id={SETTINGS_ID} controls={controls} />
                  )}
                </div>
              )}
        </div>
      </div>
    </section>
  );
}

/** Keeps the size of the idle timer while saved data loads. */
function TimerSkeleton() {
  return (
    <div
      role="group"
      aria-busy="true"
      aria-label="Loading"
      className="flex flex-col gap-4 px-5 pt-2 pb-5 *:rounded-[10px] *:bg-secondary sm:gap-4.5 sm:px-6 sm:pt-3 sm:pb-6 ultrawide:gap-5.75"
    >
      <div className="h-6.75 w-[62%]" />
      <div className="h-25 sm:h-29.25 ultrawide:h-38" />
      <div className="h-6" />
      <div className="h-13 sm:h-12" />
    </div>
  );
}

function OtherTabNote() {
  return (
    <div role="status" className="flex gap-3 rounded-md border bg-secondary p-4">
      <Copy aria-hidden="true" className="my-0.5 size-5 shrink-0" />
      <div>
        <p className="font-semibold">Flow is open in another tab</p>
        <p>Use that tab to control the timer. This one only shows the time.</p>
      </div>
    </div>
  );
}

/** The line beside the digits when there is room for only one. */
export function collapsedDetail({ timer, settings, owner, elsewhere, currentTask }: TimerControls): string {
  if (timer.status === "completed") {
    return timer.interval.kind === "focus"
      ? formatWords(timer.interval.durationMs / 1000)
      : "";
  }

  if (timer.status === "paused") {
    return "Paused";
  }

  if (timer.status === "running" && timer.interval.kind !== "focus") {
    return INTERVAL_NAMES[timer.interval.kind];
  }

  // The text in the field is for the next session of the open workspace.
  if (elsewhere) {
    return currentTask
      ? `${owner.name}: ${currentTask.title}`
      : owner.name;
  }

  return currentTask?.title ?? settings.intention;
}

/**
 * A state change can remove the focused control, for example Reset when time
 * runs out. Focus then moves to the primary action instead of being lost.
 */
function useFocusRecovery() {
  const primaryRef = useRef<HTMLButtonElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (document.activeElement === document.body && lastFocused.current?.isConnected === false) {
      primaryRef.current?.focus();
    }
  });

  return {
    primaryRef,
    onFocus: (event: FocusEvent<HTMLElement>) => {
      lastFocused.current = event.target;
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      // Switching tabs also blurs, but then the element stays active.
      if (document.activeElement !== event.target) {
        lastFocused.current = null;
      }
    },
  };
}
