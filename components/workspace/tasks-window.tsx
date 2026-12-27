import type { RefObject } from "react";

import { Trash2, TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { TimerControls } from "@/hooks/use-timer";
import type { Column, Task, TaskCommand } from "@/lib/tasks/tasks";

import { Button } from "@/components/ui/button";
import { useTaskDrag } from "@/hooks/use-task-drag";
import { createId } from "@/lib/id";
import { chosenTask } from "@/lib/storage/flow-data";
import { archivedTasks, COLUMN_NAMES, COLUMNS, MAX_TITLE_LENGTH, tasksIn } from "@/lib/tasks/tasks";
import { cn } from "@/lib/utils";

import type { TaskAction } from "./task-card";
import type { ToolWindowState } from "./tool-window";

import { DeleteQuestion } from "./delete-question";
import { TaskCard, TaskEditor } from "./task-card";
import { ToolWindow } from "./tool-window";

const HINTS: Record<Column, string> = {
  backlog: "Or type a task in the timer and press Start.",
  progress: "What you are working on now.",
  done: "Finished tasks stay here until you archive them.",
};

type TasksWindowProps = ToolWindowState & {
  controls: TimerControls;
  titleRef: RefObject<HTMLHeadingElement | null>;
};

type Part = "complete" | "menu" | "restore";

export function TasksWindow({ controls, titleRef, ...state }: TasksWindowProps) {
  const { tasks, workspace, problem, changeTask } = controls;
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [shownId, setShownId] = useState(workspace.id);
  const [message, setMessage] = useState("");
  const boardRef = useRef<HTMLDivElement>(null);

  // A card that moves or leaves takes the focus with it. The first of these
  // that is still on the screen gets it, otherwise the title.
  const nextFocus = useRef<{ ids: string[]; part: Part } | null>(null);

  useEffect(() => {
    const next = nextFocus.current;

    nextFocus.current = null;

    if (next) {
      const target = next.ids
        .map(id => boardRef.current?.querySelector<HTMLElement>(`[data-task="${id}"] [data-part="${next.part}"]`))
        .find(element => element?.offsetParent);

      (target ?? titleRef.current)?.focus();
    }
  }, [tasks, titleRef]);

  // Another workspace opens with its board.
  if (shownId !== workspace.id) {
    setShownId(workspace.id);
    setArchiveOpen(false);
    setMessage("");
  }

  /** Announces the change, because its result can be out of sight. */
  function change(command: TaskCommand, said: string, focus?: { ids: string[]; part: Part }) {
    nextFocus.current = focus ?? null;
    setMessage(said);
    void changeTask(command);
  }

  function toggleArchive(open: boolean) {
    flushSync(() => {
      setArchiveOpen(open);
      setMessage("");
    });
    titleRef.current?.focus();
  }

  return (
    <ToolWindow
      tool="tasks"
      title={archiveOpen ? "Archive" : "Tasks"}
      name="tasks"
      className="tasks-window [--tool-width:440px]"
      tall
      titleRef={titleRef}
      back={archiveOpen
        ? {
            label: "Back to tasks",
            onClick: () => toggleArchive(false),
          }
        : undefined}
      actions={!archiveOpen && tasks.length > 0 && (
        <Button variant="ghost" size="quiet" className="text-muted-foreground hover:text-foreground" onClick={() => toggleArchive(true)}>
          Archive
        </Button>
      )}
      footer={problem !== null && (
        <div role="status" className="flex shrink-0 items-center gap-2.5 border-t py-1 pr-1 pl-5 text-[15px]/5.5">
          <TriangleAlert aria-hidden="true" className="size-4.5 shrink-0 text-muted-foreground" />
          <span className="flex-1">Not saved. Kept until you close this tab.</span>
          <Button variant="ghost" size="quiet" className="text-ring" onClick={controls.retrySaving}>Try again</Button>
        </div>
      )}
      {...state}
    >
      <div ref={boardRef} className="@container px-5 pt-3 pb-5">
        {archiveOpen
          ? <Archive tasks={tasks} onChange={change} />
          : <Board key={workspace.id} controls={controls} onChange={change} />}
      </div>
      <p role="status" className="sr-only">{message}</p>
    </ToolWindow>
  );
}

type OnChange = (command: TaskCommand, said: string, focus?: { ids: string[]; part: Part }) => void;

/** Three columns, or one with a switch where they do not fit. */
function Board({ controls, onChange }: { controls: TimerControls; onChange: OnChange }) {
  const { tasks, workspace } = controls;
  const [shownColumn, setShownColumn] = useState<Column>("backlog");
  const [editingId, setEditingId] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const drag = useTaskDrag((id, column, beforeId) => {
    onChange({ type: "move", id, column, beforeId }, `Moved to ${COLUMN_NAMES[column]}`);
  });
  const relation = relateToTimer(controls);

  function stopEditing(task: Task) {
    flushSync(() => setEditingId(null));
    boardRef.current?.querySelector<HTMLElement>(`[data-task="${task.id}"] [data-part="menu"]`)?.focus();
  }

  function act(task: Task, column: Task[], action: TaskAction) {
    const index = column.indexOf(task);
    // The card after this one, then the one before it.
    const neighbors = [column[index + 1], column[index - 1]].filter(other => other !== undefined).map(other => other.id);
    const place = (beforeId: string | null): TaskCommand => ({
      type: "move",
      id: task.id,
      column: task.column,
      beforeId,
    });

    switch (action.type) {
      case "work":
        void relation.workOn(task);
        boardRef.current?.querySelector<HTMLElement>(`[data-task="${task.id}"] [data-part="menu"]`)?.focus();
        break;
      case "edit":
        setEditingId(task.id);
        break;
      case "send":
        onChange({ type: "send", id: task.id, column: action.column }, `Moved to ${COLUMN_NAMES[action.column]}`, { ids: neighbors, part: "menu" });
        break;
      case "up":
        onChange(place(column[index - 1]?.id ?? null), "Moved up", {
          ids: [task.id],
          part: "menu",
        });
        break;
      case "down":
        onChange(place(column[index + 2]?.id ?? null), "Moved down", {
          ids: [task.id],
          part: "menu",
        });
        break;
      case "archive":
        onChange({
          type: "archive",
          ids: [task.id],
        }, "Archived", { ids: neighbors, part: "menu" });
        break;
    }
  }

  return (
    <div ref={boardRef} className="grid grid-cols-1 gap-3 @min-[41rem]:grid-cols-3 @min-[41rem]:gap-5">
      <div role="group" aria-label="Column" className="flex gap-1 rounded-md border bg-secondary p-1 @min-[41rem]:hidden">
        {COLUMNS.map(column => (
          <Button
            key={column}
            variant="ghost"
            size="segment"
            aria-pressed={column === shownColumn}
            // Long counts take a second line instead of widening the window.
            className="min-w-0 flex-auto leading-4.5 whitespace-normal"
            onClick={() => setShownColumn(column)}
          >
            {`${COLUMN_NAMES[column]} ${tasksIn(tasks, column).length}`}
          </Button>
        ))}
      </div>
      {COLUMNS.map((column) => {
        const cards = tasksIn(tasks, column);
        const over = drag.over?.column === column
          ? drag.over
          : null;

        return (
          <section
            key={column}
            aria-labelledby={`${titleId}-${column}`}
            className={cn("min-w-0 flex-col gap-3 @min-[41rem]:flex", column === shownColumn
              ? "flex"
              : "hidden")}
            {...drag.getColumnProps(column)}
          >
            <div className="flex h-6 items-center gap-2 text-[15px]/6 @max-[41rem]:sr-only">
              <h3 id={`${titleId}-${column}`} className="font-semibold">{COLUMN_NAMES[column]}</h3>
              <span className="mr-auto text-muted-foreground">{cards.length}</span>
              {column === "done" && cards.length > 0 && <ArchiveAll cards={cards} className="@max-[41rem]:hidden" onChange={onChange} />}
            </div>
            {column === "done" && cards.length > 0 && (
              <div className="-my-1.5 flex justify-end @min-[41rem]:hidden">
                <ArchiveAll cards={cards} onChange={onChange} />
              </div>
            )}
            {column !== "done" && (
              <AddTask
                // With three columns one field is enough.
                className={column === "progress"
                  ? "@min-[41rem]:hidden"
                  : undefined}
                onAdd={title => onChange({
                  type: "add",
                  id: createId(),
                  workspaceId: workspace.id,
                  title,
                  column,
                }, "Task added")}
              />
            )}
            {cards.length === 0 && (
              <p className={cn("text-[15px]/5.5 text-muted-foreground", over && "rounded-sm shadow-[0_-3px_0_var(--primary)]")}>
                {HINTS[column]}
              </p>
            )}
            {cards.length > 0 && (
              <ul className="flex flex-col gap-2.5">
                {cards.map((task, index) => task.id === editingId
                  ? (
                      <TaskEditor
                        key={task.id}
                        task={task}
                        onCancel={() => stopEditing(task)}
                        onSave={(title) => {
                          onChange({ type: "rename", id: task.id, title }, "");
                          stopEditing(task);
                        }}
                      />
                    )
                  : (
                      <TaskCard
                        key={task.id}
                        task={task}
                        badge={relation.describe(task)}
                        canWork={relation.canWorkOn(task)}
                        isFirst={index === 0}
                        isLast={index === cards.length - 1}
                        dragged={drag.draggedId === task.id}
                        drop={findDrop(over, task, index === cards.length - 1)}
                        onComplete={() => act(task, cards, {
                          type: "send",
                          column: column === "done"
                            ? "progress"
                            : "done",
                        })}
                        onAction={action => act(task, cards, action)}
                        {...drag.getCardProps(task)}
                      />
                    ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function findDrop(over: { beforeId: string | null } | null, task: Task, isLast: boolean) {
  if (over?.beforeId === task.id) {
    return "before";
  }

  return over && over.beforeId === null && isLast
    ? "after"
    : undefined;
}

/** How tasks relate to the timer. */
function relateToTimer(controls: TimerControls) {
  const { timer } = controls;
  const interval = (timer.status === "running" || timer.status === "paused") && timer.interval.kind === "focus"
    ? timer.interval
    : null;
  const chosenId = chosenTask(controls)?.id;

  return {
    describe: ({ id }: Task): string | null => {
      if (interval) {
        return interval.taskId === id
          ? "In this session"
          : null;
      }

      return chosenId === id
        ? "In the timer"
        : null;
    },
    // A session that has a task keeps it.
    canWorkOn: ({ id, column }: Task): boolean => column !== "done"
      && (interval
        ? interval.taskId === undefined
        : id !== chosenId),
    workOn: (task: Task) => interval
      ? controls.nameSession("", task)
      : controls.chooseTask(task.id),
  };
}

function AddTask({ className, onAdd }: { className?: string; onAdd: (title: string) => void }) {
  const [title, setTitle] = useState("");

  return (
    <form
      className={className}
      onSubmit={(event) => {
        event.preventDefault();

        if (title.trim() !== "") {
          onAdd(title);
          setTitle("");
        }
      }}
    >
      <input
        type="text"
        aria-label="Add a task"
        placeholder="Add a task"
        autoComplete="off"
        enterKeyHint="done"
        maxLength={MAX_TITLE_LENGTH}
        value={title}
        className="h-12 w-full rounded-md border border-input bg-secondary px-3.5 text-[17px] transition-[border-color] duration-140 ease-flow placeholder:text-muted-foreground placeholder:opacity-100 hover:border-border-hover"
        onChange={event => setTitle(event.target.value)}
      />
    </form>
  );
}

function ArchiveAll({ cards, className, onChange }: { cards: Task[]; className?: string; onChange: OnChange }) {
  return (
    <Button
      variant="ghost"
      size="quiet"
      className={cn("-mr-3 text-ring", className)}
      onClick={() => onChange({
        type: "archive",
        ids: cards.map(task => task.id),
      }, "Archived", { ids: [], part: "menu" })}
    >
      Archive all
    </Button>
  );
}

function Archive({ tasks, onChange }: { tasks: Task[]; onChange: OnChange }) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const cards = archivedTasks(tasks);

  if (cards.length === 0) {
    return <p className="text-[15px]/5.5 text-muted-foreground">Nothing here yet. Archived tasks can be restored.</p>;
  }

  function getNeighbors(index: number) {
    return [cards[index + 1], cards[index - 1]].filter(other => other !== undefined).map(other => other.id);
  }

  function keep(id: string) {
    flushSync(() => setDeletingId(null));
    listRef.current?.querySelector<HTMLElement>(`[data-task="${id}"] [data-part="delete"]`)?.focus();
  }

  return (
    <ul ref={listRef} className="flex flex-col gap-2.5">
      {cards.map((task, index) => task.id === deletingId
        ? (
            <li key={task.id} className="rounded-md border bg-secondary px-4 pt-3.5 pb-4">
              <DeleteQuestion
                title={`Delete “${task.title}”?`}
                detail="Its focus sessions still count."
                onKeep={() => keep(task.id)}
                onDelete={() => onChange({ type: "delete", id: task.id }, "Deleted", {
                  ids: getNeighbors(index),
                  part: "restore",
                })}
              />
            </li>
          )
        : (
            <li key={task.id} data-task={task.id} className="flex items-start rounded-md border bg-secondary py-0.5 pr-0.5 pl-4">
              <p className="min-w-0 flex-1 py-2.5 text-base/6 font-medium wrap-anywhere">{task.title}</p>
              <Button
                variant="ghost"
                size="quiet"
                data-part="restore"
                aria-label={`Restore ${task.title}`}
                className="text-ring"
                onClick={() => onChange({ type: "restore", id: task.id }, `Restored to ${COLUMN_NAMES[task.column]}`, {
                  ids: getNeighbors(index),
                  part: "restore",
                })}
              >
                Restore
              </Button>
              <Button
                variant="ghost"
                size="icon"
                data-part="delete"
                aria-label={`Delete ${task.title}`}
                onClick={() => setDeletingId(task.id)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
    </ul>
  );
}
