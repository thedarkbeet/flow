import { describe, expect, it } from "vitest";

import type { Column, Task, TaskCommand } from "./tasks";

import { applyTaskCommand, archivedTasks, isTask, MAX_TITLE_LENGTH, normalizeTitle, openTasks, tasksIn } from "./tasks";

const NOW = 1_000_000;

function run(commands: TaskCommand[], tasks: Task[] = []): Task[] {
  return commands.reduce((current, command, index) => applyTaskCommand(current, command, NOW + index), tasks);
}

function add(id: string, column: Column = "backlog"): TaskCommand {
  return {
    type: "add",
    id,
    workspaceId: "default",
    title: `Task ${id}`,
    column,
  };
}

function ids(tasks: Task[], column: Column = "backlog") {
  return tasksIn(tasks, column).map(task => task.id).join("");
}

const abc = run([
  add("c"),
  add("b"),
  add("a"),
]);

it("adds a task at the top, once", () => {
  expect(ids(abc)).toBe("abc");
  expect(applyTaskCommand(abc, add("b"), NOW)).toBe(abc);
});

it("does not add a blank task and keeps a title to one line", () => {
  expect(run([
    {
      ...add("a"),
      title: " \n ",
    } as TaskCommand,
  ])).toEqual([]);
  expect(normalizeTitle(" Read\n chapter  4 ")).toBe("Read chapter 4");
  expect(normalizeTitle("я".repeat(300))).toHaveLength(MAX_TITLE_LENGTH);
});

it("renames a task, but not to nothing", () => {
  expect(run([
    { type: "rename", id: "a", title: "New" },
  ], abc).find(task => task.id === "a")?.title).toBe("New");
  expect(applyTaskCommand(abc, { type: "rename", id: "a", title: " " }, NOW)).toBe(abc);
});

describe("moving", () => {
  const move = (id: string, column: Column, beforeId: string | null): TaskCommand => ({ type: "move", id, column, beforeId });

  it.each([
    [
      "up",
      move("c", "backlog", "b"),
      "acb",
    ],
    [
      "down",
      move("a", "backlog", "c"),
      "bac",
    ],
    [
      "to the end",
      move("a", "backlog", null),
      "bca",
    ],
    [
      "to the top",
      move("c", "backlog", "a"),
      "cab",
    ],
    [
      "before a task that is gone",
      move("a", "backlog", "x"),
      "bca",
    ],
  ])("%s", (_, command, expected) => {
    expect(ids(run([command], abc))).toBe(expected);
  });

  it("changes the column and leaves the other tasks alone", () => {
    const next = run([
      move("b", "progress", null),
    ], abc);

    expect([
      ids(next),
      ids(next, "progress"),
    ]).toEqual(["ac", "b"]);
    expect(next.find(task => task.id === "a")).toBe(abc.find(task => task.id === "a"));
  });

  it("sends a task to the top of another column, once", () => {
    const next = run([
      add("d", "done"),
      { type: "send", id: "b", column: "done" },
    ], abc);

    expect([
      ids(next),
      ids(next, "done"),
    ]).toEqual(["ac", "bd"]);
    expect(applyTaskCommand(next, { type: "send", id: "d", column: "done" }, NOW)).toBe(next);
  });

  it("to the same place changes nothing", () => {
    const next = run([
      move("b", "backlog", "c"),
    ], abc);

    expect(ids(next)).toBe("abc");
    expect(applyTaskCommand(next, move("b", "backlog", "c"), NOW)).toBe(next);
  });
});

describe("the archive", () => {
  const archived = run([
    {
      type: "archive",
      ids: ["a"],
    },
    {
      type: "archive",
      ids: ["b"],
    },
  ], abc);

  it("hides tasks and shows the latest first", () => {
    expect(ids(archived)).toBe("c");
    expect(archivedTasks(archived).map(task => task.id)).toEqual(["b", "a"]);
  });

  it("returns a task to the top of its column", () => {
    expect(ids(run([
      { type: "restore", id: "b" },
    ], archived))).toBe("bc");
  });

  it("is the only place to delete from", () => {
    expect(applyTaskCommand(archived, { type: "delete", id: "c" }, NOW)).toBe(archived);
    expect(run([
      { type: "delete", id: "a" },
    ], archived).map(task => task.id).toSorted()).toEqual(["b", "c"]);
  });

  it("does not move or archive a task twice", () => {
    expect(applyTaskCommand(archived, {
      type: "archive",
      ids: ["a", "x"],
    }, NOW)).toBe(archived);
    expect(applyTaskCommand(archived, {
      type: "move",
      id: "a",
      column: "done",
      beforeId: null,
    }, NOW)).toBe(archived);
  });
});

it("offers tasks in progress first and never finished ones", () => {
  expect(openTasks(run([
    add("p", "progress"),
    add("d", "done"),
  ], abc)).map(task => task.id).join("")).toBe("pabc");
});

it("recognizes damaged tasks", () => {
  const [task] = abc;

  expect(isTask(task)).toBe(true);

  for (const damage of [
    { title: "" },
    { title: 5 },
    { column: "later" },
    { order: 0.5 },
    { archivedAt: "today" },
    { id: "" },
  ]) {
    expect(isTask({
      ...task,
      ...damage,
    })).toBe(false);
  }
});
