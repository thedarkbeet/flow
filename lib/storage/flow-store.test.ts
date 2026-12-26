import { IDBFactory } from "fake-indexeddb";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { TimerCommand } from "@/lib/timer/timer";
import type { WorkspaceSettings } from "@/lib/workspaces/workspaces";

import { openWorkspace } from "@/lib/workspaces/settings";

import type { Channel, FlowStore } from "./flow-store";

import { createFlowStore } from "./flow-store";
import { createRepository } from "./repository";

import "fake-indexeddb/auto";

const MINUTE = 60_000;

let time: number;
let channels: Set<Channel>;
let locks: LockManager;
let currentName: string | null;

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  time = Date.UTC(2026, 11, 24, 10);
  channels = new Set();
  locks = createLocks();
  currentName = null;
});

/** A browser tab whose storage can be broken and repaired. */
function openTab({ broken = false } = {}) {
  const repository = createRepository({
    read: () => currentName,
    write: (name) => {
      currentName = name;
    },
  });
  const storage = { broken };

  const guarded = Object.fromEntries(
    Object.entries(repository).map(([name, method]) => [
      name,
      (...args: never[]) => storage.broken && name !== "close"
        ? Promise.reject(new Error("Blocked"))
        : (method as (...args: never[]) => unknown)(...args),
    ]),
  ) as typeof repository;

  const store = createFlowStore({
    repository: guarded,
    locks,
    openChannel,
    now: () => time,
  });

  store.start();

  return { store, storage };
}

function startFocus(id: string): TimerCommand {
  return {
    type: "start-focus",
    id,
    durationMs: 25 * MINUTE,
    workspaceId: "default",
  };
}

function home(settings: Partial<WorkspaceSettings>) {
  return {
    workspaces: { default: settings },
  };
}

function status(store: FlowStore) {
  return store.getSnapshot().timer.status;
}

function ready(store: FlowStore) {
  return vi.waitFor(() => expect(store.getSnapshot().loading).toBe(false));
}

describe("while storage works", () => {
  it("keeps two tabs in step", async () => {
    const { store: a } = openTab();
    const { store: b } = openTab();

    await Promise.all([
      ready(a),
      ready(b),
    ]);
    await a.send(startFocus("a"));
    await vi.waitFor(() => expect(status(b)).toBe("running"));
    await b.send({ type: "pause", intervalId: "a" });
    await vi.waitFor(() => expect(status(a)).toBe("paused"));
    await a.changeSettings(home({ intention: "Read" }));
    await vi.waitFor(() => expect(openWorkspace(b.getSnapshot().settings).intention).toBe("Read"));

    expect(a.getSnapshot()).toEqual(b.getSnapshot());
    expect(a.getSnapshot()).toMatchObject({ problem: null, readOnly: false });
  });

  it("shows typed text at once and saves the last value", async () => {
    const { store: a } = openTab();

    await ready(a);

    const writes = ["R", "Re", "Read"].map(intention => a.changeSettings(home({ intention })));

    expect(openWorkspace(a.getSnapshot().settings).intention).toBe("Read");

    await Promise.all(writes);
    a.stop();

    const { store: b } = openTab();

    await ready(b);
    expect(openWorkspace(b.getSnapshot().settings).intention).toBe("Read");
  });
});

describe("while storage fails", () => {
  it("keeps working in memory and saves everything after a retry", async () => {
    const { store, storage } = openTab({ broken: true });

    await ready(store);
    expect(store.getSnapshot()).toMatchObject({ problem: "unavailable", readOnly: false });

    await store.send(startFocus("a"));
    await store.changeSettings(home({ intention: "Read" }));
    time += 25 * MINUTE;
    await store.refresh();
    expect(status(store)).toBe("completed");

    await store.retry();
    expect(store.getSnapshot().problem).toBe("unavailable");

    storage.broken = false;
    await store.retry();
    expect(store.getSnapshot().problem).toBeNull();

    const { store: other } = openTab();

    await ready(other);
    expect(other.getSnapshot()).toMatchObject({
      timer: {
        status: "completed",
        interval: { id: "a" },
        focusCounts: { default: 1 },
      },
      settings: {
        workspaces: [
          { intention: "Read" },
        ],
      },
    });
  });

  it("keeps tasks and notes and saves them with the next change of a note", async () => {
    const { store, storage } = openTab();
    const save = (text: string, base: string) => store.apply({
      note: {
        type: "save",
        id: "n",
        workspaceId: "default",
        text,
        base,
        copyId: "copy",
      },
    });

    await ready(store);
    await save("Lab", "");
    storage.broken = true;
    await store.apply({
      task: {
        type: "add",
        id: "t",
        workspaceId: "default",
        title: "Read",
        column: "backlog",
      },
    });
    await save("Lab 2", "Lab");
    await save("Lab 3", "Lab 2");

    expect(store.getSnapshot()).toMatchObject({
      problem: "unavailable",
      tasks: [
        { id: "t" },
      ],
      notes: [
        { text: "Lab 3" },
      ],
    });
    expect(store.hasUnsavedNotes()).toBe(true);

    storage.broken = false;
    await save("Lab 4", "Lab 3");

    expect(store.getSnapshot().problem).toBeNull();
    expect(store.hasUnsavedNotes()).toBe(false);

    const { store: other } = openTab();

    await ready(other);
    expect(other.getSnapshot()).toMatchObject({
      tasks: [
        { id: "t" },
      ],
      notes: [
        { id: "n", text: "Lab 4" },
      ],
    });
    expect(other.getSnapshot().notes).toHaveLength(1);
  });

  it("reports a change that a read-only tab cannot make", async () => {
    const { store: a } = openTab({ broken: true });

    await ready(a);

    const { store: b } = openTab({ broken: true });

    await vi.waitFor(() => expect(b.getSnapshot().readOnly).toBe(true));
    expect(await b.apply({
      task: { type: "delete", id: "t" },
    })).toBe(false);
    expect(await a.apply({
      task: { type: "delete", id: "t" },
    })).toBe(true);
  });

  it("refuses to restore a backup during a session or while nothing is saved", async () => {
    const { store, storage } = openTab();

    await ready(store);

    const backup = await store.collect();

    await store.send(startFocus("a"));
    await expect(store.restore(backup)).rejects.toThrow("Not now");
    await store.send({ type: "reset", intervalId: "a" });
    await store.restore(backup);
    expect(currentName).toMatch(/^flow-/);

    storage.broken = true;
    await store.send(startFocus("b"));
    await expect(store.collect()).rejects.toThrow();
    await expect(store.restore(backup)).rejects.toThrow();
  });

  it("carries on with the command whose write failed", async () => {
    const { store, storage } = openTab();

    await ready(store);
    await store.send(startFocus("a"));
    storage.broken = true;
    await store.send({ type: "pause", intervalId: "a" });

    expect(store.getSnapshot()).toMatchObject({
      timer: { status: "paused" },
      problem: "unavailable",
    });
  });

  it("makes a second tab read-only until the first one closes", async () => {
    const { store: a } = openTab({ broken: true });

    await ready(a);
    await a.send(startFocus("a"));

    const { store: b } = openTab({ broken: true });

    await vi.waitFor(() => expect(b.getSnapshot()).toMatchObject({
      readOnly: true,
      timer: { status: "running" },
    }));
    await b.send({ type: "pause", intervalId: "a" });
    expect(status(b)).toBe("running");

    a.stop();
    await vi.waitFor(() => expect(b.getSnapshot().readOnly).toBe(false));
    await b.send({ type: "pause", intervalId: "a" });
    expect(status(b)).toBe("paused");
  });

  it("frees the second tab once the first one can save", async () => {
    const { store: a, storage: storageA } = openTab({ broken: true });

    await ready(a);

    const { store: b, storage: storageB } = openTab({ broken: true });

    await vi.waitFor(() => expect(b.getSnapshot().readOnly).toBe(true));
    storageA.broken = false;
    storageB.broken = false;
    await a.retry();
    await vi.waitFor(() => expect(b.getSnapshot()).toMatchObject({ readOnly: false, problem: null }));
  });
});

function openChannel(): Channel {
  const channel: Channel = {
    onmessage: null,
    postMessage(message) {
      for (const other of channels) {
        if (other !== channel) {
          const data = structuredClone(message);

          queueMicrotask(() => other.onmessage?.({ data } as MessageEvent));
        }
      }
    },
    close: () => channels.delete(channel),
  };

  channels.add(channel);

  return channel;
}

/** The part of Web Locks that Flow uses. Node 22 does not have them. */
function createLocks(): LockManager {
  type Request = { shared: boolean; run: () => Promise<unknown> };

  const held = new Set<Request>();
  let waiting: Request[] = [];

  const free = (request: Request) => [...held].every(other => other.shared && request.shared);

  function next() {
    while (waiting[0] && free(waiting[0])) {
      const request = waiting.shift()!;

      held.add(request);
      void Promise.resolve().then(request.run);
    }
  }

  function request(_: string, options: LockOptions, callback: (lock: unknown) => unknown) {
    return new Promise((resolve, reject) => {
      const entry: Request = {
        shared: options.mode === "shared",
        run: async () => {
          const result = await callback({});

          held.delete(entry);
          next();
          resolve(result);
        },
      };

      if (options.ifAvailable && (waiting.length > 0 || !free(entry))) {
        resolve(callback(null));
        return;
      }

      options.signal?.addEventListener("abort", () => {
        if (waiting.includes(entry)) {
          waiting = waiting.filter(other => other !== entry);
          reject(new Error("Aborted"));
          next();
        }
      });
      waiting.push(entry);
      next();
    });
  }

  return { request } as unknown as LockManager;
}
