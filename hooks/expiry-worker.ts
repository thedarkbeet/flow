// Browsers delay timers of a hidden page by up to a minute, but not those of its workers.
addEventListener("message", ({ data: delay }: MessageEvent<number>) => {
  setTimeout(postMessage, delay, null);
});
