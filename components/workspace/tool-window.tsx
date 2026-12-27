import type { ReactNode, Ref } from "react";

import { ChevronDown, ChevronLeft, ChevronUp, X } from "lucide-react";

import type { WindowMove } from "@/hooks/use-windows";
import type { ToolName } from "@/lib/windows/windows";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { titleRow, windowSurface } from "./window";
import { WindowHandle } from "./window-handle";

export type ToolWindowState = {
  ref: Ref<HTMLElement>;
  shown: boolean;
  collapsed: boolean;
  titleRef: Ref<HTMLHeadingElement>;
  move: WindowMove;
  /** The window is in use, so it comes to the front. */
  onActivate: () => void;
  onToggleCollapsed: () => void;
  onHide: () => void;
};

type ToolWindowProps = ToolWindowState & {
  tool: ToolName;
  title: string;
  /** The name in button labels. The title can change inside a window. */
  name?: string;
  className?: string;
  /** Takes the place of the title, which stays for screen readers. */
  header?: ReactNode;
  /** A collapsed window can be expanded in any case. */
  collapsible?: boolean;
  /** On a phone the window takes all the space below the timer. */
  tall?: boolean;
  /** Leads back to the main view of the window. */
  back?: { label: string; onClick: () => void };
  /** On a phone it floats above Exit focus and is not a sheet. */
  inFocus?: boolean;
  /** Buttons beside the title. */
  actions?: ReactNode;
  /** A row that stays in sight while the content scrolls. */
  footer?: ReactNode;
  children: ReactNode;
};

/** A window that opens from the dock: a sheet on a phone, a corner window elsewhere. */
export function ToolWindow({
  ref,
  tool,
  title,
  name = title.toLowerCase(),
  shown,
  collapsed,
  titleRef,
  className,
  header,
  collapsible = true,
  tall = false,
  back,
  inFocus = false,
  actions,
  footer,
  children,
  move,
  onActivate,
  onToggleCollapsed,
  onHide,
}: ToolWindowProps) {
  return (
    <section
      ref={ref}
      aria-label={title}
      // A press on an empty part of the window gives it the focus, which Escape needs.
      tabIndex={-1}
      data-window={tool}
      data-shown={shown}
      data-tall={tall}
      data-in-focus={inFocus}
      className={cn(windowSurface, "tool-window presence flex flex-col outline-none data-[shown=false]:translate-y-2", className)}
      onPointerDownCapture={onActivate}
      onFocusCapture={onActivate}
      // Escape leads back first and closes the window after that.
      onKeyDown={(event) => {
        if (event.key === "Escape" && back && !event.defaultPrevented && !event.nativeEvent.isComposing) {
          event.preventDefault();
          back.onClick();
        }
      }}
    >
      <div
        data-back={back !== undefined}
        className={cn(titleRow, "relative z-10 flex shrink-0 items-center pr-1", header ? "h-14 gap-1 pl-2" : "h-12 data-[back=false]:pl-5 data-[back=true]:pl-1")}
        onPointerDown={move.onPointerDown}
        onDoubleClick={move.onDoubleClick}
      >
        <WindowHandle name={name} move={move} />
        {back && (
          <Button variant="ghost" size="icon" aria-label={back.label} onClick={back.onClick}>
            <ChevronLeft aria-hidden="true" />
          </Button>
        )}
        <h2 ref={titleRef} tabIndex={-1} className={cn("mr-auto min-w-0 truncate rounded-sm text-[15px]/6 font-semibold", header && "sr-only")}>{title}</h2>
        {header}
        {!collapsed && actions}
        {(collapsible || collapsed) && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={collapsed
              ? `Expand ${name}`
              : `Collapse ${name}`}
            className="max-sm:hidden"
            onClick={onToggleCollapsed}
          >
            {collapsed
              ? <ChevronDown aria-hidden="true" />
              : <ChevronUp aria-hidden="true" />}
          </Button>
        )}
        <Button variant="ghost" size="icon" aria-label={`Hide ${name}`} onClick={onHide}>
          <X aria-hidden="true" />
        </Button>
      </div>
      <div
        className={cn(
          "grid min-h-0 duration-200 ease-flow",
          // The content is visible at once when it opens, so that it can take the focus.
          collapsed ? "transition-[grid-template-rows,visibility] sm:invisible sm:grid-rows-[0fr]" : "grid-rows-[1fr] transition-[grid-template-rows]",
        )}
      >
        {/* The negative margin leaves room for the focus ring inside the scroll area. */}
        <div className="-mt-2 min-h-0 overflow-x-hidden overflow-y-auto">
          {children}
        </div>
      </div>
      {!collapsed && footer}
    </section>
  );
}
