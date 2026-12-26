export const COLUMNS = ["backlog", "progress", "done"] as const;

export type Column = typeof COLUMNS[number];

export const COLUMN_NAMES: Record<Column, string> = {
  backlog: "Backlog",
  progress: "In Progress",
  done: "Done",
};

export const MAX_TITLE_LENGTH = 200;

export type Task = {
  id: string;
  workspaceId: string;
  title: string;
  /** An archived task keeps its column and returns to it. */
  column: Column;
  /** Position in the column, lowest first. */
  order: number;
  createdAt: number;
  archivedAt: number | null;
};

export type TaskCommand
  = | { type: "add"; id: string; workspaceId: string; title: string; column: Column }
    | { type: "rename"; id: string; title: string }
    /** Without beforeId the task goes to the end of the column. */
    | { type: "move"; id: string; column: Column; beforeId: string | null }
    /** To the top of another column. */
    | { type: "send"; id: string; column: Column }
    | { type: "archive"; ids: string[] }
    | { type: "restore"; id: string }
    | { type: "delete"; id: string };

/**
 * Returns the same array when nothing changed, and keeps the objects of tasks
 * that did not. A repeated command has no further effect.
 */
export function applyTaskCommand(tasks: Task[], command: TaskCommand, now: number): Task[] {
  if (command.type === "add") {
    const title = normalizeTitle(command.title);

    if (title === "" || tasks.some(task => task.id === command.id)) {
      return tasks;
    }

    const { id, workspaceId, column } = command;

    return [
      ...tasks,
      {
        id,
        workspaceId,
        title,
        column,
        order: topOrder(tasks, workspaceId, column),
        createdAt: now,
        archivedAt: null,
      },
    ];
  }

  if (command.type === "archive") {
    const archived = new Set(command.ids);

    return tasks.some(task => archived.has(task.id) && !isArchived(task))
      ? tasks.map(task => archived.has(task.id) && !isArchived(task)
          ? { ...task, archivedAt: now }
          : task)
      : tasks;
  }

  const task = findTask(tasks, command.id);

  if (!task) {
    return tasks;
  }

  switch (command.type) {
    case "rename": {
      const title = normalizeTitle(command.title);

      return title === "" || title === task.title
        ? tasks
        : replace(tasks, { ...task, title });
    }

    case "move":
      return isArchived(task)
        ? tasks
        : move(tasks, task, command.column, command.beforeId);

    case "send":
      return isArchived(task) || task.column === command.column
        ? tasks
        : replace(tasks, {
            ...task,
            column: command.column,
            order: topOrder(tasks, task.workspaceId, command.column),
          });

    case "restore":
      return isArchived(task)
        ? replace(tasks, {
            ...task,
            order: topOrder(tasks, task.workspaceId, task.column),
            archivedAt: null,
          })
        : tasks;

    // Only the archive offers this, and another tab may have restored the task.
    case "delete":
      return isArchived(task)
        ? tasks.filter(other => other !== task)
        : tasks;
  }
}

function move(tasks: Task[], task: Task, column: Column, beforeId: string | null): Task[] {
  const current = tasksIn(tasksOf(tasks, task.workspaceId), column);
  const others = current.filter(other => other !== task);
  const index = others.findIndex(other => other.id === beforeId);
  const next = index === -1
    ? [...others, task]
    : others.toSpliced(index, 0, task);

  if (task.column === column && next.every((other, position) => other === current[position])) {
    return tasks;
  }

  const orders = new Map(next.map((other, position) => [other, position]));

  return tasks.map((other) => {
    const order = orders.get(other);

    return order === undefined || (other.order === order && other.column === column)
      ? other
      : { ...other, column, order };
  });
}

function replace(tasks: Task[], next: Task): Task[] {
  return tasks.map(task => task.id === next.id
    ? next
    : task);
}

function topOrder(tasks: Task[], workspaceId: string, column: Column): number {
  const first = tasksIn(tasksOf(tasks, workspaceId), column)[0];

  return first
    ? first.order - 1
    : 0;
}

export function tasksOf(tasks: Task[], workspaceId: string): Task[] {
  return tasks.filter(task => task.workspaceId === workspaceId);
}

/** What the board of a workspace shows in a column, in order. */
export function tasksIn(tasks: Task[], column: Column): Task[] {
  return tasks
    .filter(task => task.column === column && !isArchived(task))
    // The ID settles equal positions the same way in every tab.
    .sort((a, b) => a.order - b.order || (a.id < b.id
      ? -1
      : 1));
}

/** The latest one first. */
export function archivedTasks(tasks: Task[]): Task[] {
  return tasks
    .filter(isArchived)
    .sort((a, b) => b.archivedAt! - a.archivedAt!);
}

export function findTask(tasks: Task[], id: string | null | undefined): Task | undefined {
  return tasks.find(task => task.id === id);
}

export function isArchived(task: Task): boolean {
  return task.archivedAt !== null;
}

/** Neither done nor archived, so it can be worked on. In Progress comes first. */
export function openTasks(tasks: Task[]): Task[] {
  return [
    ...tasksIn(tasks, "progress"),
    ...tasksIn(tasks, "backlog"),
  ];
}

export function isOpen(task: Task): boolean {
  return !isArchived(task) && task.column !== "done";
}

/** A few open tasks whose title contains the text. */
export function suggestTasks(tasks: Task[], text: string, limit = 3): Task[] {
  const query = normalizeTitle(text).toLowerCase();

  return openTasks(tasks)
    .filter(task => task.title.toLowerCase().includes(query))
    .slice(0, limit);
}

/** An open task with this very title is meant again and does not need a copy. */
export function findOpenTitle(tasks: Task[], text: string): Task | undefined {
  const title = normalizeTitle(text).toLowerCase();

  return openTasks(tasks).find(task => task.title.toLowerCase() === title);
}

/** A title is one line. */
export function normalizeTitle(title: string): string {
  return title.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE_LENGTH).trim();
}

export function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const task = value as Record<string, unknown>;

  return isId(task.id)
    && isId(task.workspaceId)
    && typeof task.title === "string"
    && task.title.trim() !== ""
    && task.title.length <= MAX_TITLE_LENGTH
    && COLUMNS.includes(task.column as Column)
    && Number.isSafeInteger(task.order)
    && isTime(task.createdAt)
    && (task.archivedAt === null || isTime(task.archivedAt));
}

function isId(value: unknown): boolean {
  return typeof value === "string" && value !== "" && value.length <= 64;
}

function isTime(value: unknown): boolean {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
