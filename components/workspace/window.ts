import { cn } from "@/lib/utils";

/** Surface shared by the timer, the dock and every other Flow window. */
export const windowSurface = cn(
  "rounded-xl border bg-card text-card-foreground shadow-window",
  // Text of a window below would show through.
  "data-[over=true]:bg-card-solid",
  "data-[moving=true]:border-border-hover data-[moving=true]:shadow-moving",
);

/** The title row moves a window where there is room for it. The handle takes the place of its padding. */
export const titleRow = "movable:cursor-grab movable:touch-none movable:pl-0! movable:select-none movable:in-data-[moving=true]:cursor-grabbing";
