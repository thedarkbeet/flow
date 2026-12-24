import { useEffect } from "react";

import type { TimerState } from "@/lib/timer/timer";

import { useRemainingSeconds } from "@/hooks/use-remaining-seconds";
import { describeTitle, describeTransition } from "@/lib/timer/describe";

/** Reports the timer outside its window: in the tab title and to screen readers. */
export function TimerStatus({ timer }: { timer: TimerState }) {
  const title = describeTitle(timer, useRemainingSeconds(timer));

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

  return <p role="status" className="sr-only">{describeTransition(timer)}</p>;
}
