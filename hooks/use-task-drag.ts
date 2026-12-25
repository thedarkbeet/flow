import type { DragEvent } from "react";

import { useState } from "react";

import type { Column, Task } from "@/lib/tasks/tasks";

/** Keeps cards out of text fields and files out of the board. */
const DRAG_TYPE = "application/x-flow-task";

type Drag = {
  id: string;
  over: { column: Column; beforeId: string | null } | null;
};

/** Dragging with the means of the browser. Touch screens use the menu. */
export function useTaskDrag(onDrop: (id: string, column: Column, beforeId: string | null) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);

  return {
    draggedId: drag?.id ?? null,
    over: drag?.over ?? null,
    getCardProps: ({ id }: Task) => ({
      onDragStart(event: DragEvent<HTMLLIElement>) {
        event.dataTransfer.setData(DRAG_TYPE, id);
        event.dataTransfer.effectAllowed = "move";
        setDragImage(event);
        setDrag({ id, over: null });
      },
      onDragEnd: () => setDrag(null),
    }),
    getColumnProps: (column: Column) => ({
      onDragOver(event: DragEvent<HTMLElement>) {
        if (!drag || !event.dataTransfer.types.includes(DRAG_TYPE)) {
          return;
        }

        event.preventDefault();
        event.dataTransfer.dropEffect = "move";

        const beforeId = findPlace(event.currentTarget, event.clientY);

        if (drag.over?.column !== column || drag.over.beforeId !== beforeId) {
          setDrag({
            id: drag.id,
            over: { column, beforeId },
          });
        }
      },
      onDragLeave(event: DragEvent<HTMLElement>) {
        if (drag && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDrag({ id: drag.id, over: null });
        }
      },
      onDrop(event: DragEvent<HTMLElement>) {
        if (drag) {
          event.preventDefault();
          setDrag(null);
          onDrop(drag.id, column, findPlace(event.currentTarget, event.clientY, drag.id));
        }
      },
    }),
  };
}

/** The card that the pointer is above, or null below the last one. */
function findPlace(column: HTMLElement, y: number, ignoredId?: string): string | null {
  for (const card of column.querySelectorAll<HTMLElement>("[data-task]")) {
    const { top, height } = card.getBoundingClientRect();

    if (y < top + height / 2 && card.dataset.task !== ignoredId) {
      return card.dataset.task!;
    }
  }

  return null;
}

/** The card itself is translucent, so its picture needs a solid background. */
function setDragImage(event: DragEvent<HTMLLIElement>) {
  const card = event.currentTarget;
  const { left, top, width } = card.getBoundingClientRect();
  const picture = document.createElement("div");
  const copy = card.cloneNode(true) as HTMLElement;

  copy.removeAttribute("data-task");
  copy.classList.add("bg-drag", "shadow-menu", "-rotate-1");
  picture.append(copy);
  Object.assign(picture.style, {
    position: "fixed",
    top: "0",
    left: "-9999px",
    width: `${width + 32}px`,
    padding: "16px",
  });
  picture.ariaHidden = "true";
  document.body.append(picture);
  event.dataTransfer.setDragImage(picture, event.clientX - left + 16, event.clientY - top + 16);

  // The browser has taken the picture by then.
  setTimeout(() => picture.remove());
}
