/** A local calendar day such as 2026-12-27. Days sort as text. */
export type Day = string;

/** As in Date.getDay, 0 is Sunday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Calendar = {
  /** The local day of an instant. */
  dayOf: (at: number) => Day;
  /** The first day of the week that contains the day. */
  weekOf: (day: Day) => Day;
};

export function deviceTimeZone(): string {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Only the step from an instant to a day needs the time zone. Days are then
 * counted without a clock, because a local day can last 23 or 25 hours.
 */
export function createCalendar(timeZone: string, firstWeekday: Weekday): Calendar {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return {
    dayOf(at) {
      const parts = Object.fromEntries(format.formatToParts(at).map(({ type, value }) => [type, value]));

      return `${parts.year}-${parts.month}-${parts.day}`;
    },
    weekOf(day) {
      const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();

      return addDays(day, -((weekday - firstWeekday + 7) % 7));
    },
  };
}

export function addDays(day: Day, count: number): Day {
  const date = new Date(`${day}T00:00:00Z`);

  date.setUTCDate(date.getUTCDate() + count);

  return date.toISOString().slice(0, 10);
}
