import type { ReactNode, Ref } from "react";

import { TriangleAlert, X } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { windowSurface } from "./window";

type NoticeProps = {
  title: string;
  titleRef?: Ref<HTMLHeadingElement>;
  /** The buttons. */
  actions: ReactNode;
  children: ReactNode;
  /** Without it the message has no way to be hidden. */
  onHide?: () => void;
};

/** A window about a problem. It never covers the timer and never leaves by itself. */
export function Notice({ title, titleRef, actions, children, onHide }: NoticeProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn(windowSurface, "notice animate-in duration-200 ease-flow fade-in slide-in-from-bottom-2")}
    >
      <div className="flex items-start gap-3 pt-1 pr-1 pl-5">
        <TriangleAlert aria-hidden="true" className="my-3 size-5 shrink-0" />
        <h2 ref={titleRef} id={titleId} tabIndex={-1} className="my-2.5 flex-1 rounded-sm font-semibold">
          {title}
        </h2>
        {onHide && (
          <Button variant="ghost" size="icon" aria-label="Hide this message" onClick={onHide}>
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-4 pr-5 pb-5 pl-13">
        <p className="text-muted-foreground">{children}</p>
        <div className="flex flex-wrap gap-3">{actions}</div>
      </div>
    </section>
  );
}
