/** All numbers are CSS pixels from the top left corner of the page. */
export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
export type Box = Point & Size;

/** Measured from the nearest edges, so that a window in a corner stays there when the browser changes its size. */
export type Place = {
  x: number;
  y: number;
  fromRight: boolean;
  fromBottom: boolean;
  /** A person put it there. A place that Flow found is forgotten when the window closes. */
  chosen: boolean;
};

/** The closest that a window comes to the edges, the dock and a notice. */
export const EDGE = 12;

/** Between windows that Flow puts beside each other. */
const GAP = 24;

/** How far a window moves up and to the left if nothing is free. */
const CASCADE = 32;

/** With a gap, boxes that are closer than the gap count too. */
export function overlaps(a: Box, b: Box, gap = 0): boolean {
  return a.x < b.x + b.width + gap
    && b.x < a.x + a.width + gap
    && a.y < b.y + b.height + gap
    && b.y < a.y + a.height + gap;
}

export function toPlace({ x, y, width, height }: Box, screen: Size, chosen: boolean): Place {
  const right = screen.width - x - width;
  const bottom = screen.height - y - height;
  const fromRight = right < x;
  const fromBottom = bottom < y;

  return {
    x: Math.max(0, Math.round(fromRight ? right : x)),
    y: Math.max(0, Math.round(fromBottom ? bottom : y)),
    fromRight,
    fromBottom,
    chosen,
  };
}

/** Where a window of this size stands. It may be off the screen, see fit. */
export function toPoint({ x, y, fromRight, fromBottom }: Place, { width, height }: Size, screen: Size): Point {
  return {
    x: fromRight
      ? screen.width - x - width
      : x,
    y: fromBottom
      ? screen.height - y - height
      : y,
  };
}

/** The nearest point inside the screen and off the obstacles. */
export function fit(box: Box, screen: Size, obstacles: Box[]): Point {
  const x = clamp(box.x, screen.width - EDGE - box.width);
  const y = clamp(box.y, screen.height - EDGE - box.height);
  const point = nearest(
    { x, y },
    [
      x,
      ...obstacles.flatMap(other => [other.x - EDGE - box.width, other.x + other.width + EDGE]),
    ],
    [
      y,
      ...obstacles.flatMap(other => [other.y - EDGE - box.height, other.y + other.height + EDGE]),
    ],
    { box, screen, obstacles },
  );

  return point ?? { x, y };
}

/** The usual point of a window or the nearest free one. If nothing is free, it lies over the others. */
export function findFree(usual: Box, screen: Size, windows: Box[], obstacles: Box[]): Point {
  const { width, height } = usual;
  const free = nearest(
    usual,
    [
      usual.x,
      screen.width - usual.x - width,
      ...windows.flatMap(other => [other.x - GAP - width, other.x + other.width + GAP]),
    ],
    [
      usual.y,
      screen.height - usual.y - height,
      ...windows.flatMap(other => [other.y - GAP - height, other.y + other.height + GAP]),
      ...obstacles.map(other => other.y - 16 - height),
    ],
    {
      box: usual,
      screen,
      obstacles: [
        ...windows,
        ...obstacles,
      ],
    },
  );

  if (free) {
    return free;
  }

  const point = { x: usual.x, y: usual.y };

  // Windows of different heights can share the lower corner, and the smaller one would be out of sight.
  while (windows.some(other => (isNear(other.x, point.x) && isNear(other.y, point.y))
    || (isNear(other.x + other.width, point.x + width) && isNear(other.y + other.height, point.y + height)))) {
    point.x -= CASCADE;
    point.y -= CASCADE;
  }

  return fit({
    ...usual,
    ...point,
  }, screen, obstacles);
}

function isNear(a: number, b: number): boolean {
  return Math.abs(a - b) < GAP;
}

/** The closest combination that is on the screen and clear of every obstacle. */
function nearest(from: Point, xs: number[], ys: number[], { box: { width, height }, screen, obstacles }: { box: Size; screen: Size; obstacles: Box[] }): Point | null {
  let best: Point | null = null;
  let shortest = Infinity;

  for (const x of xs) {
    for (const y of ys) {
      const distance = Math.hypot(x - from.x, y - from.y);

      if (
        distance < shortest
        && x >= EDGE
        && y >= EDGE
        && x + width <= screen.width - EDGE
        && y + height <= screen.height - EDGE
        && !obstacles.some(other => overlaps({ x, y, width, height }, other, EDGE))
      ) {
        best = { x, y };
        shortest = distance;
      }
    }
  }

  return best;
}

/** A window larger than the screen shows its title. */
function clamp(value: number, max: number): number {
  return Math.max(EDGE, Math.min(value, max));
}
