import type { DragEvent, KeyboardEvent, Ref } from "react";

import { Menu } from "@base-ui/react/menu";
import { Circle, CircleCheck, Ellipsis } from "lucide-react";
import { useRef, useState } from "react";

import type { Column, Task } from "@/lib/tasks/tasks";

import { Button } from "@/components/ui/button";
import { COLUMN_NAMES, COLUMNS, MAX_TITLE_LENGTH } from "@/lib/tasks/tasks";
import { cn } from "@/lib/utils";

export type TaskAction
  = | { type: "work" }
    | { type: "edit" }
    | { type: "send"; column: Column }
    | { type: "up" }
    | { type: "down" }
    | { type: "archive" };

type TaskCardProps = {
  task: Task;
  /** What the timer has to do with this task. */
  badge: string | null;
  canWork: boolean;
  isFirst: boolean;
  isLast: boolean;
  dragged: boolean;
  drop?: "before" | "after";
  onComplete: () => void;
  onAction: (action: TaskAction) => void;
  onDragStart: (event: DragEvent<HTMLLIElement>) => void;
  onDragEnd: () => void;
};

/** One button completes the task, and the menu has every other action. Dragging is an addition. */
export function TaskCard({
  task,
  badge,
  canWork,
  isFirst,
  isLast,
  dragged,
  drop,
  onComplete,
  onAction,
  onDragStart,
  onDragEnd,
}: TaskCardProps) {
  const done = task.column === "done";

  return (
    <li
      draggable
      data-task={task.id}
      data-drop={drop}
      className={cn(
        "task-card relative flex cursor-grab items-start rounded-md border bg-secondary p-0.5 transition-[border-color,opacity] duration-140 ease-flow hover:border-border-hover",
        badge && "border-primary hover:border-primary",
        dragged && "opacity-45",
      )}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <Button
        variant="ghost"
        size="icon"
        data-part="complete"
        aria-label={`${done ? "Reopen" : "Complete"} ${task.title}`}
        className={done ? "text-ring hover:text-ring" : undefined}
        onClick={onComplete}
      >
        {done
          ? <CircleCheck aria-hidden="true" />
          : <Circle aria-hidden="true" />}
      </Button>
      <div className="min-w-0 flex-1 py-2.5">
        <p className={cn("text-base/6 font-medium wrap-anywhere", done && "text-muted-foreground")}>{task.title}</p>
        {badge && <p className="text-[15px]/5.5 text-ring">{badge}</p>}
      </div>
      <TaskMenu task={task} canWork={canWork} isFirst={isFirst} isLast={isLast} onAction={onAction} />
    </li>
  );
}

type TaskMenuProps = Pick<TaskCardProps, "task" | "canWork" | "isFirst" | "isLast" | "onAction">;

/** Moves that are not possible are left out. */
function TaskMenu({ task, canWork, isFirst, isLast, onAction }: TaskMenuProps) {
  const acted = useRef(false);

  function renderItem(label: string, action: TaskAction) {
    return (
      <Menu.Item
        key={label}
        className="flex h-11 cursor-pointer items-center rounded-sm px-3.5 text-[15px] font-medium outline-none select-none data-highlighted:bg-accent"
        onClick={() => {
          acted.current = true;
          onAction(action);
        }}
      >
        {label}
      </Menu.Item>
    );
  }

  return (
    <Menu.Root
      modal={false}
      onOpenChange={(open) => {
        if (open) {
          acted.current = false;
        }
      }}
    >
      <Menu.Trigger
        render={(
          <Button variant="ghost" size="icon" data-part="menu" aria-label={`Actions for ${task.title}`}>
            <Ellipsis aria-hidden="true" />
          </Button>
        )}
      />
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} collisionPadding={12} className="z-20">
          {/* An action can move or remove the card, so the board places the focus. */}
          <Menu.Popup
            finalFocus={() => !acted.current}
            className="flex max-h-(--available-height) w-55 flex-col overflow-y-auto rounded-[14px] border bg-menu p-1.25 text-foreground shadow-menu outline-none transition-opacity duration-140 ease-flow data-ending-style:opacity-0 data-starting-style:opacity-0"
          >
            {canWork && renderItem("Work on this", { type: "work" })}
            {renderItem("Edit", { type: "edit" })}
            <MenuLine />
            {COLUMNS.filter(column => column !== task.column).map(column =>
              renderItem(`Move to ${COLUMN_NAMES[column]}`, { type: "send", column }))}
            {!isFirst && renderItem("Move up", { type: "up" })}
            {!isLast && renderItem("Move down", { type: "down" })}
            <MenuLine />
            {renderItem("Archive", { type: "archive" })}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function MenuLine() {
  return <Menu.Separator className="my-1 h-px shrink-0 bg-border" />;
}

type TaskEditorProps = {
  task: Task;
  onSave: (title: string) => void;
  onCancel: () => void;
};

const startEditing: Ref<HTMLTextAreaElement> = (element) => {
  element?.focus();
  element?.setSelectionRange(element.value.length, element.value.length);
};

/** Takes the place of the card. Enter saves and Escape cancels. */
export function TaskEditor({ task, onSave, onCancel }: TaskEditorProps) {
  const [title, setTitle] = useState(task.title);
  const blank = title.trim() === "";

  function save() {
    if (!blank) {
      onSave(title);
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    }
    else if (event.key === "Enter" && event.target instanceof HTMLTextAreaElement) {
      event.preventDefault();
      save();
    }
  }

  return (
    <li className="flex flex-col gap-2.5 rounded-md border bg-secondary p-2.5" onKeyDown={onKeyDown}>
      <textarea
        ref={startEditing}
        aria-label="Task"
        rows={2}
        enterKeyHint="done"
        maxLength={MAX_TITLE_LENGTH}
        value={title}
        className="field-sizing-content max-h-40 min-h-18.5 w-full resize-none rounded-md border border-input bg-secondary px-3.5 py-3 text-[17px]/6 transition-[border-color] duration-140 ease-flow hover:border-border-hover"
        onChange={event => setTitle(event.target.value)}
      />
      <div className="flex gap-2">
        <Button className="h-11 flex-1" disabled={blank} onClick={save}>Save</Button>
        <Button variant="secondary" className="h-11" onClick={onCancel}>Cancel</Button>
      </div>
    </li>
  );
}
