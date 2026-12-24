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

    [first, second].forEach(ref => ref.current && observer.observe(ref.current));
    window.addEventListener("resize", listener);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", listener);
    };
  }, [first, second, active]);
}
