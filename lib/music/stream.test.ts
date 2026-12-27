import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { openStream } from "./stream";

/** Each piece of data is ten seconds long. */
class FakeBuffer extends EventTarget {
  from = 0;
  to = 0;

  get buffered() {
    return {
      length: this.to > this.from
        ? 1
        : 0,
      start: () => this.from,
      end: () => this.to,
    };
  }

  appendBuffer() {
    this.to += 10;
    queueMicrotask(() => this.dispatchEvent(new Event("updateend")));
  }

  remove(_: number, end: number) {
    this.from = end;
    queueMicrotask(() => this.dispatchEvent(new Event("updateend")));
  }
}

class FakeSource extends EventTarget {
  static last: FakeSource;
  static isTypeSupported = () => true;
  readyState = "open";
  buffer = new FakeBuffer();

  constructor() {
    super();
    FakeSource.last = this;
  }

  addSourceBuffer() {
    return this.buffer;
  }

  endOfStream() {
    this.readyState = "ended";
  }
}

const audio = { currentTime: 0 };
const handlers = {
  onData: vi.fn(),
  onRefused: vi.fn(),
};
let send: ReadableStreamDefaultController<Uint8Array>;

function answer(headers: Record<string, string>) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(new ReadableStream({
    start(controller) {
      send = controller;
    },
  }), { headers })));
}

function open() {
  const stream = openStream("https://radio.example.com/live", audio as HTMLAudioElement, handlers);

  FakeSource.last.dispatchEvent(new Event("sourceopen"));

  return stream!;
}

const settle = () => vi.advanceTimersByTimeAsync(10);

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.stubGlobal("MediaSource", FakeSource);
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:stream");
  audio.currentTime = 0;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("leaves the address to a browser without Media Source", () => {
  vi.stubGlobal("MediaSource", undefined);
  expect(openStream("https://radio.example.com/live", audio as HTMLAudioElement, handlers)).toBeNull();
});

it("hands over the data and drops what has been heard", async () => {
  answer({ "content-type": "audio/mpeg" });
  open();
  await settle();

  for (let heard = 0; heard <= 70; heard += 10) {
    audio.currentTime = heard;
    send.enqueue(new Uint8Array(1));
    await settle();
  }

  expect(handlers.onData).toHaveBeenCalledTimes(8);
  expect(FakeSource.last.buffer.from).toBe(40);
  expect(handlers.onRefused).not.toHaveBeenCalled();
});

it("stops reading a source that is a minute ahead", async () => {
  answer({ "content-type": "audio/mpeg" });
  open();
  await settle();

  for (let piece = 0; piece < 20; piece += 1) {
    send.enqueue(new Uint8Array(1));
  }

  await settle();
  expect(FakeSource.last.buffer.to).toBe(70);

  audio.currentTime = 15;
  await vi.advanceTimersByTimeAsync(1000);
  expect(FakeSource.last.buffer.to).toBe(80);
});

it.each([
  [
    "another format",
    { "content-type": "audio/aac" },
  ],
  [
    "a file",
    { "content-type": "audio/mpeg", "content-length": "500" },
  ],
])("refuses %s", async (_, headers) => {
  answer(headers);
  open();
  await settle();
  expect(handlers.onRefused).toHaveBeenCalledOnce();
});

it("refuses a station that forbids reading, but not one that breaks off later", async () => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))));
  open();
  await settle();
  expect(handlers.onRefused).toHaveBeenCalledOnce();

  answer({ "content-type": "audio/mpeg" });
  open();
  await settle();
  send.enqueue(new Uint8Array(1));
  await settle();
  send.error(new TypeError("network error"));
  await settle();
  expect(handlers.onRefused).toHaveBeenCalledOnce();
  expect(FakeSource.last.readyState).toBe("ended");
});

it("says nothing after it is closed", async () => {
  answer({ "content-type": "audio/mpeg" });

  const stream = open();

  stream.close();
  await settle();
  expect(handlers.onRefused).not.toHaveBeenCalled();
  expect(handlers.onData).not.toHaveBeenCalled();
});
