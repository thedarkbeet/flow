import type { ReactNode, Ref } from "react";

import { ChevronDown, ChevronUp, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { windowSurface } from "./window";

export type ToolWindowState = {
  ref: Ref<HTMLElement>;
  shown: boolean;
  collapsed: boolean;
  titleRef: Ref<HTMLHeadingElement>;
  onToggleCollapsed: () => void;
  onHide: () => void;
};

type ToolWindowProps = ToolWindowState & {
  title: string;
  className?: string;
  children: ReactNode;
};

/** A window that opens from the dock: a sheet on a phone, a corner window elsewhere. */
export function ToolWindow({
  ref,
  title,
  shown,
  collapsed,
  titleRef,
  className,
  children,
  onToggleCollapsed,
  onHide,
}: ToolWindowProps) {
  const name = title.toLowerCase();

  return (
    <section
      ref={ref}
      aria-label={title}
      data-shown={shown}
      className={cn(windowSurface, "tool-window presence flex flex-col data-[shown=false]:translate-y-2", className)}
    >
      <div className="relative z-10 flex h-12 shrink-0 items-center pr-1 pl-5">
        <h2 ref={titleRef} tabIndex={-1} className="mr-auto rounded-sm text-[15px]/6 font-semibold">{title}</h2>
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
        <Button variant="ghost" size="icon" aria-label={`Hide ${name}`} onClick={onHide}>
          <X aria-hidden="true" />
        </Button>
      </div>
      <div
        className={cn(
          "grid min-h-0 transition-[grid-template-rows,visibility] duration-200 ease-flow",
          collapsed ? "sm:invisible sm:grid-rows-[0fr]" : "grid-rows-[1fr]",
        )}
      >
        {/* The negative margin leaves room for the focus ring inside the scroll area. */}
        <div className="-mt-2 min-h-0 overflow-x-hidden overflow-y-auto">
          {children}
        </div>
      </div>
    </section>
  );
}
