import type { Ref } from "react";

import { TriangleAlert, X } from "lucide-react";

import type { SavingProblem } from "@/lib/storage/flow-store";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { windowSurface } from "./window";

type SavingNoticeProps = {
  problem: SavingProblem;
  titleRef: Ref<HTMLHeadingElement>;
  onRetry: () => void;
  onStartFresh: () => void;
  onHide: () => void;
};

export function SavingNotice({ problem, titleRef, onRetry, onStartFresh, onHide }: SavingNoticeProps) {
  const unreadable = problem === "unreadable";

  return (
    <section
      aria-labelledby="saving-notice-title"
      className={cn(windowSurface, "notice animate-in duration-200 ease-flow fade-in slide-in-from-bottom-2")}
    >
      <div className="flex items-start gap-3 pt-1 pr-1 pl-5">
        <TriangleAlert aria-hidden="true" className="my-3 size-5 shrink-0" />
        <h2 ref={titleRef} id="saving-notice-title" tabIndex={-1} className="my-2.5 flex-1 rounded-sm font-semibold">
          {unreadable ? "Saved data could not be read" : "Changes are not being saved"}
        </h2>
        {!unreadable && (
          <Button variant="ghost" size="icon" aria-label="Hide this message" onClick={onHide}>
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-4 pr-5 pb-5 pl-13">
        {unreadable
          ? (
              <p className="text-muted-foreground">
                Flow opened with default settings and is not saving yet. Your old data is still in this browser.
                Starting fresh sets it aside and does not delete it.
              </p>
            )
          : (
              <p className="text-muted-foreground">
                This browser is blocking storage.
                {" "}
                <span className="max-sm:hidden">
                  You can keep working, but closing this tab will lose the timer and your settings.
                </span>
                <span className="sm:hidden">Closing this tab will lose the timer and your settings.</span>
              </p>
            )}
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onRetry}>Try again</Button>
          {unreadable && <Button variant="secondary" onClick={onStartFresh}>Start fresh</Button>}
        </div>
      </div>
    </section>
  );
}
