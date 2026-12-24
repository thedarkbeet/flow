import type { RefObject } from "react";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";

const VISIBLE_MS = 3000;

type ZenControlsOptions = {
  active: boolean;
  /** A finished interval waits for an answer, so the controls stay. */
  waiting: boolean;
  controlsRef: RefObject<HTMLElement | null>;
  /** Takes focus over when the controls fade with focus inside. */
  sceneRef: RefObject<HTMLElement | null>;
};

/** Shows the Zen controls for a moment after every sign of activity. */
export function useZenControls({ active, waiting, controlsRef, sceneRef }: ZenControlsOptions) {
  const [wasActive, setWasActive] = useState(active);
  const [awake, setAwake] = useState(active);
  const lastActivity = useRef(0);
  const lastPointer = useRef("");

  // The controls show on entry, so that a person sees the way back.
  if (wasActive !== active) {
    setWasActive(active);
    setAwake(active);
  }
  else if (active && waiting && !awake) {
    setAwake(true);
  }

  function wake() {
    lastActivity.current = Date.now();

    if (!awake) {
      // Applied at once, so that the Tab that woke the controls already reaches them.
      flushSync(() => setAwake(true));
    }
  }

  function isHeld() {
    const controls = controlsRef.current;

    // A button that was clicked keeps focus, but only keyboard focus holds the controls.
    // After a touch the browser goes on reporting a hover that is not there.
    return waiting
      || controls?.querySelector(":focus-visible") != null
      || (controls?.matches(":hover") === true && lastPointer.current !== "touch");
  }

  /** Returns how long to wait before the next look, or null once the controls are hidden. */
  const rest = useEffectEvent((): number | null => {
    if (isHeld()) {
      lastActivity.current = Date.now();
    }

    const left = lastActivity.current + VISIBLE_MS - Date.now();

    if (left > 0) {
      return left;
    }

    const hadFocus = controlsRef.current?.contains(document.activeElement);

    setAwake(false);

    if (hadFocus) {
      sceneRef.current?.focus();
    }

    return null;
  });

  useEffect(() => {
    if (!awake) {
      return;
    }

    let timeout: ReturnType<typeof setTimeout>;

    function check() {
      const wait = rest();

      if (wait !== null) {
        timeout = setTimeout(check, wait);
      }
    }

    timeout = setTimeout(check, VISIBLE_MS);

    return () => clearTimeout(timeout);
  }, [awake]);

  const onActivity = useEffectEvent((event: Event) => {
    if (event instanceof PointerEvent) {
      lastPointer.current = event.pointerType;
    }

    if (event instanceof KeyboardEvent && event.key !== "Tab") {
      return;
    }

    // A tap wakes the controls with its click. Earlier, it would press the button that appears under it.
    if (event.type === "pointermove" && lastPointer.current === "touch") {
      return;
    }

    wake();
  });

  useEffect(() => {
    if (!active) {
      return;
    }

    const listener = (event: Event) => onActivity(event);
    const events = ["pointermove", "click", "keydown"];

    events.forEach(type => window.addEventListener(type, listener));

    return () => events.forEach(type => window.removeEventListener(type, listener));
  }, [active]);

  return { visible: active && awake, wake };
}
