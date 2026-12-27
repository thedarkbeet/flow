import type { MouseEvent, PointerEvent as ReactPointerEvent, RefObject } from "react";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";

import type { Box, Place, Point, Size } from "@/lib/windows/geometry";
import type { WindowLayout, WindowName } from "@/lib/windows/windows";

import { findFree, fit, overlaps, toPlace, toPoint } from "@/lib/windows/geometry";

/** A shorter movement is a press. */
const DRAG_THRESHOLD = 4;

/** What windows never cover. */
const OBSTACLES = ".dock, .notice";

export type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

/** Everything that the title row of a window needs to move it. */
export type WindowMove = {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onDoubleClick: (event: MouseEvent<HTMLElement>) => void;
  onStep: (x: number, y: number) => void;
  onCorner: (corner: Corner) => void;
  onUsual: () => void;
  onAllUsual: () => void;
};

type WindowsOptions = {
  mainRef: RefObject<HTMLElement | null>;
  /** Windows move only where there is room for it. */
  movable: boolean;
  /** The windows on the screen, from back to front. */
  shown: WindowName[];
  /** Stays in front of all others. */
  pinned: WindowName | null;
  places: WindowLayout["places"];
  onPlace: (places: { name: WindowName; place: Place | null }[]) => void;
};

/**
 * Puts the windows where they belong. The usual places come from the style
 * sheet. Everything else is written to the elements, so moving a window
 * renders nothing.
 */
export function useWindows({ mainRef, movable, shown, pinned, places, onPlace }: WindowsOptions) {
  const [message, setMessage] = useState("");
  const moving = useRef<{ name: WindowName; point: Point } | null>(null);
  const stopMoving = useRef<(() => void) | null>(null);

  // A handler can change the windows and then measure them, before it is created again.
  const latest = useRef({ shown, places });

  function getWindow(name: WindowName): HTMLElement | null {
    return mainRef.current!.querySelector<HTMLElement>(`[data-window="${name}"]`);
  }

  function getScreen(): Size {
    return { width: mainRef.current!.clientWidth, height: mainRef.current!.clientHeight };
  }

  function getObstacles(): Box[] {
    return [
      ...mainRef.current!.querySelectorAll<HTMLElement>(OBSTACLES),
    ].map(toBox);
  }

  /** The other windows on the screen. */
  function getOthers(name: WindowName): Box[] {
    return latest.current.shown.filter(other => other !== name).map(other => toBox(getWindow(other)!));
  }

  /** Where the style sheet puts the window. */
  function getUsualBox(element: HTMLElement): Box {
    const { left, top, right, bottom } = element.style;

    clearPosition(element);

    const box = toBox(element);

    Object.assign(element.style, { left, top, right, bottom });

    return box;
  }

  function arrange() {
    const main = mainRef.current;

    if (!main) {
      return;
    }

    if (!movable) {
      for (const element of main.querySelectorAll<HTMLElement>("[data-window]")) {
        clearPosition(element);
        element.style.zIndex = "";
        delete element.dataset.over;
      }

      return;
    }

    const screen = getScreen();
    const obstacles = getObstacles();
    const boxes: Box[] = [];
    const stack = pinned
      ? [
          ...latest.current.shown.filter(name => name !== pinned),
          pinned,
        ]
      : latest.current.shown;

    stack.forEach((name, index) => {
      const element = getWindow(name);

      if (!element) {
        return;
      }

      const place = latest.current.places[name];
      const usual = getUsualBox(element);
      const wanted = moving.current?.name === name
        ? moving.current.point
        : place
          ? toPoint(place, usual, screen)
          : usual;
      const point = fit({
        ...usual,
        ...wanted,
      }, screen, obstacles);
      const box = {
        ...usual,
        ...point,
      };

      if (place || moving.current?.name === name || point.x !== usual.x || point.y !== usual.y) {
        setPosition(element, point);
      }
      else {
        clearPosition(element);
      }

      element.style.zIndex = String(index + 1);
      // Text of a window below would show through.
      element.dataset.over = String(boxes.some(other => overlaps(box, other)));
      boxes.push(box);
    });
  }

  const onResize = useEffectEvent(arrange);
  const observer = useRef<ResizeObserver | null>(null);

  useLayoutEffect(() => {
    observer.current = new ResizeObserver(() => onResize());

    return () => observer.current!.disconnect();
  }, []);

  // Every render can change what is on the screen. The time renders elsewhere.
  useLayoutEffect(() => {
    latest.current = { shown, places };
    // Tools and notices come and go. Observing an element again changes nothing.
    mainRef.current!.querySelectorAll(`[data-window], ${OBSTACLES}`).forEach(element => observer.current!.observe(element));
    observer.current!.observe(mainRef.current!);

    if (moving.current && (!movable || !shown.includes(moving.current.name))) {
      stopMoving.current?.();
    }

    arrange();
  });

  useEffect(() => () => stopMoving.current?.(), []);

  function put(name: WindowName, point: Point, words?: string) {
    const screen = getScreen();
    const box = toBox(getWindow(name)!);
    const next = fit({
      ...box,
      ...point,
    }, screen, getObstacles());

    onPlace([
      {
        name,
        place: toPlace({
          ...box,
          ...next,
        }, screen, true),
      },
    ]);
    setMessage(words ?? describe(next));
  }

  function startMoving(name: WindowName, event: ReactPointerEvent<HTMLElement>) {
    const target = event.target as HTMLElement;

    if (!movable || !event.isPrimary || event.button !== 0 || stopMoving.current || (target.closest("button") && !target.closest("[data-handle]"))) {
      return;
    }

    const element = getWindow(name)!;
    const row = event.currentTarget;
    const { pointerId, clientX, clientY } = event;
    const from = toBox(element);
    let state: "pressed" | "moving" | "cancelled" = "pressed";

    function onMove(next: PointerEvent) {
      const x = next.clientX - clientX;
      const y = next.clientY - clientY;

      if (next.pointerId !== pointerId || state === "cancelled" || (state === "pressed" && Math.hypot(x, y) < DRAG_THRESHOLD)) {
        return;
      }

      if (state === "pressed") {
        state = "moving";
        element.dataset.moving = "true";
        // A player inside a frame would take the pointer over.
        row.setPointerCapture(pointerId);
        // The arrow keys go on from here.
        element.querySelector<HTMLElement>("[data-handle]")?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
      }

      moving.current = {
        name,
        point: fit({ ...from, x: from.x + x, y: from.y + y }, getScreen(), getObstacles()),
      };
      arrange();
    }

    function onUp(next: PointerEvent) {
      if (next.pointerId !== pointerId) {
        return;
      }

      const point = moving.current?.point;
      const moved = state !== "pressed";

      stop();

      if (moved) {
        ignoreClick();
      }

      if (point) {
        put(name, point);
      }
    }

    function onKeyDown(next: KeyboardEvent) {
      if (next.key === "Escape" && state === "moving") {
        next.preventDefault();
        next.stopPropagation();
        state = "cancelled";
        moving.current = null;
        delete element.dataset.moving;
        arrange();
        setMessage("Put back");
      }
    }

    function stop() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKeyDown, true);
      delete element.dataset.moving;
      moving.current = null;
      stopMoving.current = null;
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKeyDown, true);
    stopMoving.current = stop;
  }

  function moveToCorner(name: WindowName, corner: Corner) {
    const style = getComputedStyle(mainRef.current!);
    const [side, top, bottom] = ["--edge-x", "--edge-top", "--edge-bottom"].map(edge => Number.parseFloat(style.getPropertyValue(edge)));
    const fromRight = corner.endsWith("right");
    const fromBottom = corner.startsWith("bottom");
    const place: Place = {
      x: side!,
      y: !fromBottom
        ? top!
        : fromRight
          ? bottom!
          // The dock is in this corner.
          : getScreen().height - toBox(mainRef.current!.querySelector<HTMLElement>(".dock")!).y + 16,
      fromRight,
      fromBottom,
      chosen: true,
    };

    onPlace([
      { name, place },
    ]);
    setMessage(describe(toPoint(place, toBox(getWindow(name)!), getScreen())));
  }

  function moveToUsual(name: WindowName) {
    onPlace([
      { name, place: null },
    ]);
    setMessage("Back in its usual place");
  }

  /** The timer first, then the others from back to front, each beside the ones before it. */
  function moveAllToUsual() {
    const order = [...latest.current.shown].sort((a, b) => Number(b === "timer") - Number(a === "timer"));
    const boxes: Box[] = [];

    onPlace(order.map((name) => {
      const usual = getUsualBox(getWindow(name)!);
      const point = findFree(usual, getScreen(), boxes, getObstacles());

      boxes.push({
        ...usual,
        ...point,
      });

      return {
        name,
        place: toFoundPlace(usual, point),
      };
    }));
    setMessage("All windows are back in their usual places");
  }

  function toFoundPlace(usual: Box, point: Point): Place | null {
    return point.x === usual.x && point.y === usual.y
      ? null
      : toPlace({
          ...usual,
          ...point,
        }, getScreen(), false);
  }

  return {
    message,
    getMove: (name: WindowName): WindowMove => ({
      onPointerDown: event => startMoving(name, event),
      onDoubleClick: (event) => {
        if (movable && !(event.target as HTMLElement).closest("button")) {
          moveToUsual(name);
        }
      },
      onStep: (x, y) => {
        const box = toBox(getWindow(name)!);

        put(name, { x: box.x + x, y: box.y + y });
      },
      onCorner: corner => moveToCorner(name, corner),
      onUsual: () => moveToUsual(name),
      onAllUsual: moveAllToUsual,
    }),
    /** A window that has just opened makes way for the others, unless it has its own place. */
    settle(name: WindowName) {
      if (!movable || latest.current.places[name]) {
        return;
      }

      const usual = getUsualBox(getWindow(name)!);
      const place = toFoundPlace(usual, findFree(usual, getScreen(), getOthers(name), getObstacles()));

      if (place) {
        onPlace([
          { name, place },
        ]);
      }
    },
    /** Whether a window that was used later lies over this one. */
    isCovered(name: WindowName): boolean {
      const { shown: open } = latest.current;
      const box = toBox(getWindow(name)!);

      return movable && open.slice(open.indexOf(name) + 1).some(other => overlaps(box, toBox(getWindow(other)!)));
    },
    /** The title of a window in the middle of the screen stays under the pointer that collapses it. */
    keepTitle(name: WindowName) {
      const place = latest.current.places[name];
      const element = getWindow(name)!;
      const screen = getScreen();
      const dock = toBox(mainRef.current!.querySelector<HTMLElement>(".dock")!);
      const box = toBox(element);
      // The lowest places are at the edge and above the dock.
      const lowest = box.x < dock.x + dock.width
        ? dock.y - 16
        : dock.y + dock.height;

      if (movable && place?.chosen && place.fromBottom && screen.height - place.y < lowest) {
        onPlace([
          {
            name,
            place: { ...place, y: box.y, fromBottom: false },
          },
        ]);
      }
    },
  };
}

function toBox({ offsetLeft, offsetTop, offsetWidth, offsetHeight }: HTMLElement): Box {
  return {
    x: offsetLeft,
    y: offsetTop,
    width: offsetWidth,
    height: offsetHeight,
  };
}

function setPosition(element: HTMLElement, { x, y }: Point) {
  Object.assign(element.style, {
    left: `${x}px`,
    top: `${y}px`,
    right: "auto",
    bottom: "auto",
  });
}

function clearPosition(element: HTMLElement) {
  Object.assign(element.style, {
    left: "",
    top: "",
    right: "",
    bottom: "",
  });
}

function describe({ x, y }: Point): string {
  return `${Math.round(x)} from the left, ${Math.round(y)} from the top`;
}

/** The browser reports a click after a drag that ends on the same button. */
function ignoreClick() {
  const listener = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };

  window.addEventListener("click", listener, true);
  setTimeout(() => window.removeEventListener("click", listener, true));
}
