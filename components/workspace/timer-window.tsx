import type { Ref } from "react";

import { ChevronDown, ChevronUp, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { windowSurface } from "./window";

type TimerWindowProps = {
  shown: boolean;
  collapsed: boolean;
  focusMode: boolean;
  time: string;
  timeLabel: string;
  intention: string;
  titleRef: Ref<HTMLHeadingElement>;
  collapseButtonRef: Ref<HTMLButtonElement>;
  onIntentionChange: (intention: string) => void;
  onToggleCollapsed: () => void;
  onHide: () => void;
};

export function TimerWindow({
  shown,
  collapsed,
  focusMode,
  time,
  timeLabel,
  intention,
  titleRef,
  collapseButtonRef,
  onIntentionChange,
  onToggleCollapsed,
  onHide,
}: TimerWindowProps) {
  return (
    <section
      aria-label="Timer"
      data-shown={shown}
      className={cn(
        windowSurface,
        "presence absolute top-(--edge-top) left-(--edge-x) flex max-h-[calc(100dvh-var(--edge-top)-var(--edge-bottom)-72px)] flex-col",
        "max-sm:visible! max-sm:right-(--edge-x) max-sm:opacity-100! sm:w-104 sm:data-[shown=false]:translate-y-2 ultrawide:w-134",
      )}
    >
      <div
        className={cn(
          "relative z-10 flex shrink-0 items-center pr-1 transition-[height] duration-200 ease-flow",
          collapsed ? "h-13.5 gap-3 pl-5" : "h-12 pl-5 sm:pl-6",
        )}
      >
        {collapsed
          ? (
              <>
                <span role="timer" aria-label={timeLabel} className="text-[22px] tabular-nums">{time}</span>
                <span className="min-w-0 flex-1 truncate text-[15px] text-muted-foreground">{intention}</span>
              </>
            )
          : (
              <h2 ref={titleRef} tabIndex={-1} className="mr-auto rounded-sm text-[15px]/6 font-semibold">
                Timer
              </h2>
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
      <div
        className={cn(
          "grid min-h-0 transition-[grid-template-rows,visibility] duration-200 ease-flow",
          collapsed ? "invisible grid-rows-[0fr]" : "grid-rows-[1fr]",
        )}
      >
        {/* The negative margin leaves room for the focus ring inside the scroll area. */}
        <div className="-mt-2 min-h-0 overflow-x-hidden overflow-y-auto">
          <div className="flex flex-col gap-4 px-5 pt-2 pb-5 sm:gap-4.5 sm:px-6 sm:pt-3 sm:pb-6 ultrawide:gap-5.75">
            <input
              type="text"
              aria-label="Intention"
              placeholder="What are you working on?"
              autoComplete="off"
              value={intention}
              className="h-12 w-full shrink-0 rounded-md border border-input bg-secondary px-3.5 text-[17px] transition-[background-color,border-color,color] duration-140 ease-flow placeholder:text-muted-foreground placeholder:opacity-100 hover:border-border-hover"
              onChange={event => onIntentionChange(event.target.value)}
            />
            <div
              role="timer"
              aria-label={timeLabel}
              className="-ml-[0.05em] text-[clamp(72px,30vw,118px)] overflow-y-clip leading-[0.86] font-light tracking-[-0.0515em] whitespace-nowrap tabular-nums sm:text-[136px] ultrawide:text-[177px]"
            >
              {time}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
