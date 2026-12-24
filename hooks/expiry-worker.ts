let timeout: ReturnType<typeof setTimeout> | undefined;

// Browsers delay timers of a hidden page, but not those of its workers.
onmessage = ({ data: delay }: MessageEvent<number | null>) => {
  clearTimeout(timeout);

  if (delay !== null) {
    timeout = setTimeout(postMessage, delay, null);
  }
};
