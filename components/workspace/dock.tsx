import type { Ref } from "react";

import { useRef } from "react";

import type { TimerControls } from "@/hooks/use-timer";
import type { ToolName } from "@/lib/windows/windows";

import { Button } from "@/components/ui/button";
import { useRemainingSeconds } from "@/hooks/use-remaining-seconds";
import { formatClock } from "@/lib/timer/format";
import { cn } from "@/lib/utils";

import { windowSurface } from "./window";
import { WorkspaceMenu } from "./workspace-menu";

/** Windows that open from the dock. */
const TOOLS = [
  ["tasks", "Tasks"],
  ["notes", "Notes"],
  ["scene", "Scene"],
  ["sounds", "Sounds"],
] as const;

export type DockTool = typeof TOOLS[number][0];

type DockProps = {
  shown: boolean;
  controls: TimerControls;
  openTools: ToolName[];
  /** Sound is on, also when its window is closed. */
  soundsPlaying: boolean;
  timerShown: boolean;
  toolButtonRefs: Record<DockTool, Ref<HTMLButtonElement>>;
  workspaceButtonRef: Ref<HTMLButtonElement>;
  timerButtonRef: Ref<HTMLButtonElement>;
  focusButtonRef: Ref<HTMLButtonElement>;
  zenButtonRef: Ref<HTMLButtonElement>;
  onToggleTool: (tool: DockTool) => void;
  onCreateWorkspace: () => void;
  onManageWorkspaces: () => void;
  onToggleTimer: () => void;
  onEnterFocus: () => void;
  onEnterZen: () => void;
};

export function Dock({
  shown,
  controls,
  openTools,
  soundsPlaying,
  timerShown,
  toolButtonRefs,
  workspaceButtonRef,
  timerButtonRef,
  focusButtonRef,
  zenButtonRef,
  onToggleTool,
  onCreateWorkspace,
  onManageWorkspaces,
  onToggleTimer,
  onEnterFocus,
  onEnterZen,
}: DockProps) {
  const dockRef = useRef<HTMLElement>(null);

  return (
    <nav
      ref={dockRef}
      aria-label="Workspace"
      data-shown={shown}
      data-tool={openTools.length > 0}
      // A tab that only shows the timer does not offer the tools.
      data-tools={!controls.readOnly}
      className={cn(
        windowSurface,
        "dock presence absolute bottom-(--edge-bottom) left-(--edge-x) items-center p-1.25 max-sm:right-(--edge-x)",
        // On a phone an open sheet takes its place.
        openTools.length > 0 && "max-sm:invisible",
      )}
    >
      {!controls.readOnly && (
        <>
          <WorkspaceMenu
            ref={workspaceButtonRef}
            controls={controls}
            dockRef={dockRef}
            onCreate={onCreateWorkspace}
            onManage={onManageWorkspaces}
          />
          <DockLine />
        </>
      )}
      {!controls.readOnly && TOOLS.map(([tool, name]) => (
        <Button
          key={tool}
          ref={toolButtonRefs[tool]}
          data-tool={tool}
          variant="ghost"
          size="dock"
          aria-pressed={openTools.includes(tool)}
          className="aria-pressed:bg-secondary"
          onClick={() => onToggleTool(tool)}
        >
          {name}
          {openTools.includes(tool) && <DockMark />}
          {tool === "sounds" && soundsPlaying && !openTools.includes(tool) && (
            <span className="dock-extra ml-1.5 text-ring max-sm:sr-only">On</span>
          )}
        </Button>
      ))}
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
      <DockLine />
      <Button ref={focusButtonRef} variant="ghost" size="dock" onClick={onEnterFocus}>
        Focus
      </Button>
      <Button ref={zenButtonRef} variant="ghost" size="dock" onClick={onEnterZen}>
        Zen
      </Button>
    </nav>
  );
}

function DockLine() {
  return <span aria-hidden="true" className="dock-line mx-1 h-6 w-px bg-border" />;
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
