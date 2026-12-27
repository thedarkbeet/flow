import type { KeyboardEvent } from "react";

import { Menu } from "@base-ui/react/menu";
import { GripVertical } from "lucide-react";
import { useRef, useState } from "react";

import type { Corner, WindowMove } from "@/hooks/use-windows";

import { Button } from "@/components/ui/button";

const STEP = 16;
const LONG_STEP = 64;

const DIRECTIONS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const CORNERS: readonly [Corner, string][] = [
  ["top-left", "Top left"],
  ["top-right", "Top right"],
  ["bottom-left", "Bottom left"],
  ["bottom-right", "Bottom right"],
];

/** Shows that a window can be moved, and moves it without a mouse. */
export function WindowHandle({ name, move }: { name: string; move: WindowMove }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const byKeyboard = useRef(false);
  const wasOpen = useRef(false);

  function onKeyDown(event: KeyboardEvent) {
    const direction = DIRECTIONS[event.key];

    if (direction && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const step = event.shiftKey ? LONG_STEP : STEP;

      event.preventDefault();
      move.onStep(direction[0] * step, direction[1] * step);
    }
  }

  function renderItem(label: string, action: () => void) {
    return (
      <Menu.Item
        key={label}
        className="flex h-11 shrink-0 cursor-pointer items-center rounded-sm px-3.5 text-[15px] font-medium outline-none select-none data-highlighted:bg-accent"
        onClick={action}
      >
        {label}
      </Menu.Item>
    );
  }

  return (
    <>
      {/* Not a trigger of the menu: that one opens on the press that starts a drag, and on the arrow keys. */}
      <Button
        ref={ref}
        variant="ghost"
        size="handle"
        data-handle
        aria-label={`Move ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="ml-1 hidden cursor-grab touch-none in-data-[moving=true]:cursor-grabbing in-data-[moving=true]:bg-accent in-data-[moving=true]:text-foreground movable:inline-flex"
        // The press can start a drag, so an open menu does not wait for the click.
        onPointerDown={() => {
          wasOpen.current = open;
          setOpen(false);
        }}
        onClick={(event) => {
          byKeyboard.current = event.detail === 0;
          setOpen(byKeyboard.current || !wasOpen.current);
        }}
        onKeyDown={onKeyDown}
      >
        <GripVertical aria-hidden="true" />
      </Button>
      <Menu.Root
        modal={false}
        open={open}
        onOpenChange={(next, { reason, event }) => {
          // The handle closes the menu itself, or its click would open it again.
          if (reason !== "outside-press" || !ref.current?.contains(event.target as Node)) {
            setOpen(next);
          }
        }}
        // A trigger would do this. The person may have pressed an arrow meanwhile.
        onOpenChangeComplete={(opened) => {
          if (opened && byKeyboard.current && document.activeElement === popupRef.current) {
            popupRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
          }
        }}
      >
        <Menu.Portal>
          <Menu.Positioner anchor={ref} align="start" sideOffset={4} collisionPadding={12} className="z-20">
            <Menu.Popup
              ref={popupRef}
              aria-label={`Place of ${name}`}
              finalFocus={ref}
              className="flex max-h-(--available-height) w-60 flex-col overflow-y-auto rounded-[14px] border bg-menu p-1.25 text-foreground shadow-menu outline-none transition-opacity duration-140 ease-flow data-ending-style:opacity-0 data-starting-style:opacity-0"
            >
              {CORNERS.map(([corner, label]) => renderItem(label, () => move.onCorner(corner)))}
              <Menu.Separator className="my-1 h-px shrink-0 bg-border" />
              {renderItem("Usual place", move.onUsual)}
              {renderItem("All to usual places", move.onAllUsual)}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </>
  );
}
