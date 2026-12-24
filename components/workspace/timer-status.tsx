import { useEffect } from "react";

import type { TimerControls } from "@/hooks/use-timer";

import { useCompletionNotification } from "@/hooks/use-notifications";
import { useRemainingSeconds } from "@/hooks/use-remaining-seconds";
import { describeTitle, describeTransition } from "@/lib/timer/describe";

/** Reports the timer outside its window: in the tab title, in notifications and to screen readers. */
export function TimerStatus({ controls }: { controls: TimerControls }) {
  const { timer, problem } = controls;
  const title = describeTitle(timer, useRemainingSeconds(timer));

  useCompletionNotification(controls);

  useEffect(() => {
    if (title === null) {
      return;
    }

    const original = document.title;

    document.title = `${title} · ${original}`;

    return () => {
      document.title = original;
    };
  }, [title]);

  return <p role="status" className="sr-only">{describeTransition(timer, problem === null)}</p>;
}
