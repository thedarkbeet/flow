/** 25:00, or 1:30:00 from an hour up. */
export function formatClock(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const tail = `${pad(minutes)}:${pad(seconds)}`;

  return hours > 0
    ? `${hours}:${tail}`
    : tail;
}

/** The same time in words, for screen readers and sentences. */
export function formatWords(totalSeconds: number): string {
  const parts = [
    plural(Math.floor(totalSeconds / 3600), "hour"),
    plural(Math.floor((totalSeconds % 3600) / 60), "minute"),
    plural(totalSeconds % 60, "second"),
  ].filter(part => part !== null);

  return parts.join(" ") || "0 seconds";
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function plural(count: number, unit: string): string | null {
  return count === 0
    ? null
    : `${count} ${unit}${count === 1
      ? ""
      : "s"}`;
}
