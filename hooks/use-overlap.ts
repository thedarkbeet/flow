import type { RefObject } from "react";

import { useEffect, useEffectEvent } from "react";

/** Reports when two windows that are both open start to cover each other. */
export function useOverlap(
  first: RefObject<HTMLElement | null>,
  second: RefObject<HTMLElement | null>,
  active: boolean,
  onOverlap: () => void,
) {
  const check = useEffectEvent(() => {
    const a = first.current?.getBoundingClientRect();
    const b = second.current?.getBoundingClientRect();

    if (a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
      onOverlap();
    }
  });

  useEffect(() => {
    if (!active) {
      return;
    }

    const listener = () => check();
    const observer = new ResizeObserver(listener);

    const windows = [first.current, second.current].filter(element => element !== null);

    windows.forEach((element) => {
      observer.observe(element);
      // An opening window is a little lower until it has risen.
      element.addEventListener("transitionend", listener);
    });
    window.addEventListener("resize", listener);

    return () => {
      observer.disconnect();
      windows.forEach(element => element.removeEventListener("transitionend", listener));
      window.removeEventListener("resize", listener);
    };
  }, [first, second, active]);
}
