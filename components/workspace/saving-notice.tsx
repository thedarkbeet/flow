import type { Ref } from "react";

import type { SavingProblem } from "@/lib/storage/flow-store";

import { Button } from "@/components/ui/button";

import { Notice } from "./notice";

export const SAVING_PROBLEM_TITLES: Record<SavingProblem, string> = {
  unavailable: "Changes are not being saved",
  unreadable: "Saved data could not be read",
};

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
    <Notice
      title={SAVING_PROBLEM_TITLES[problem]}
      titleRef={titleRef}
      actions={(
        <>
          <Button variant="secondary" onClick={onRetry}>Try again</Button>
          {unreadable && <Button variant="secondary" onClick={onStartFresh}>Start fresh</Button>}
        </>
      )}
      onHide={unreadable ? undefined : onHide}
    >
      {unreadable
        ? "Flow opened with default settings and is not saving yet. Your old data is still in this browser. Starting fresh sets it aside and does not delete it."
        : (
            <>
              This browser is blocking storage.
              {" "}
              <span className="max-sm:hidden">
                You can keep working, but closing this tab will lose the timer and your settings.
              </span>
              <span className="sm:hidden">Closing this tab will lose the timer and your settings.</span>
            </>
          )}
    </Notice>
  );
}
