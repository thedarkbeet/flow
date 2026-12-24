import { useCallback, useSyncExternalStore } from "react";

import type { TimerState } from "@/lib/timer/timer";

import { displayedSeconds, remainingMs } from "@/lib/timer/timer";

/**
 * Runs the callback whenever the displayed second changes and when the tab
 * becomes visible. The time always comes from the clock, so late or throttled
 * callbacks cause no drift.
 */
export function onEverySecond(timer: TimerState, callback: () => void): () => void {
  if (timer.status !== "running") {
    return () => {};
  }

  let timeout: ReturnType<typeof setTimeout> | undefined;

  function schedule() {
    const remaining = remainingMs(timer, Date.now());

    clearTimeout(timeout);

    if (remaining > 0) {
      timeout = setTimeout(refresh, remaining % 1000 || 1000);
    }
  }

  function refresh() {
    callback();
    schedule();
  }

  schedule();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);

  return () => {
    clearTimeout(timeout);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("pageshow", refresh);
  };
}

/** Rerenders only the component that shows the time. */
export function useRemainingSeconds(timer: TimerState): number {
  const subscribe = useCallback((callback: () => void) => onEverySecond(timer, callback), [timer]);

  return useSyncExternalStore(
    subscribe,
    () => displayedSeconds(remainingMs(timer, Date.now())),
    () => 0,
  );
}
