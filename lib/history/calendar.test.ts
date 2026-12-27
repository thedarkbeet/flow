import { describe, expect, it } from "vitest";

import { addDays, createCalendar, deviceTimeZone } from "./calendar";

const MONDAY = 1;
const SUNDAY = 0;
const SATURDAY = 6;

function dayIn(timeZone: string, instant: string) {
  return createCalendar(timeZone, MONDAY).dayOf(Date.parse(instant));
}

describe("dayOf", () => {
  it("starts a new day exactly at midnight", () => {
    expect(dayIn("UTC", "2026-12-26T23:59:59.999Z")).toBe("2026-12-26");
    expect(dayIn("UTC", "2026-12-27T00:00:00.000Z")).toBe("2026-12-27");
  });

  it.each([
    ["America/New_York", "2026-12-26"],
    ["Europe/Berlin", "2026-12-27"],
    // 5 hours 45 minutes ahead of UTC.
    ["Asia/Kathmandu", "2026-12-27"],
  ])("follows the time zone of %s", (timeZone, day) => {
    expect(dayIn(timeZone, "2026-12-27T04:30:00Z")).toBe(day);
  });

  it("knows zones that are a whole day apart", () => {
    expect(dayIn("Pacific/Kiritimati", "2026-12-27T10:30:00Z")).toBe("2026-12-28");
    expect(dayIn("Pacific/Pago_Pago", "2026-12-27T10:30:00Z")).toBe("2026-12-26");
  });

  it("keeps a day of 23 hours together", () => {
    // Berlin skips from 2:00 to 3:00 on 29 March 2026.
    expect(dayIn("Europe/Berlin", "2026-03-28T22:59:59Z")).toBe("2026-03-28");
    expect(dayIn("Europe/Berlin", "2026-03-28T23:00:00Z")).toBe("2026-03-29");
    expect(dayIn("Europe/Berlin", "2026-03-29T21:59:59Z")).toBe("2026-03-29");
    expect(dayIn("Europe/Berlin", "2026-03-29T22:00:00Z")).toBe("2026-03-30");
  });

  it("keeps a day of 25 hours together", () => {
    // Berlin repeats the hour from 2:00 to 3:00 on 25 October 2026.
    expect(dayIn("Europe/Berlin", "2026-10-24T21:59:59Z")).toBe("2026-10-24");
    expect(dayIn("Europe/Berlin", "2026-10-24T22:00:00Z")).toBe("2026-10-25");
    expect(dayIn("Europe/Berlin", "2026-10-25T22:59:59Z")).toBe("2026-10-25");
    expect(dayIn("Europe/Berlin", "2026-10-25T23:00:00Z")).toBe("2026-10-26");
  });

  it("handles a day without midnight", () => {
    // Santiago skips from 0:00 to 1:00 on 7 September 2025.
    expect(dayIn("America/Santiago", "2025-09-07T03:59:59Z")).toBe("2025-09-06");
    expect(dayIn("America/Santiago", "2025-09-07T04:00:00Z")).toBe("2025-09-07");
  });
});

describe("weekOf", () => {
  // 27 December 2026 is a Sunday.
  it.each([
    [MONDAY, "2026-12-21"],
    [SUNDAY, "2026-12-27"],
    [SATURDAY, "2026-12-26"],
  ] as const)("begins on weekday %i", (firstWeekday, week) => {
    expect(createCalendar("UTC", firstWeekday).weekOf("2026-12-27")).toBe(week);
  });

  it("leaves the first day in its own week", () => {
    const { weekOf } = createCalendar("UTC", MONDAY);

    expect(weekOf("2026-12-21")).toBe("2026-12-21");
    expect(weekOf("2026-12-20")).toBe("2026-12-14");
  });

  it("crosses a new year and a leap day", () => {
    const { weekOf } = createCalendar("UTC", MONDAY);

    expect(weekOf("2027-01-03")).toBe("2026-12-28");
    expect(weekOf("2028-03-01")).toBe("2028-02-28");
  });

  it("does not depend on the time zone or on a change of the clock", () => {
    for (const timeZone of ["Pacific/Kiritimati", "Pacific/Pago_Pago", "Europe/Berlin"]) {
      const { weekOf } = createCalendar(timeZone, MONDAY);

      expect(weekOf("2026-03-29")).toBe("2026-03-23");
      expect(weekOf("2026-03-30")).toBe("2026-03-30");
      expect(weekOf("2026-10-25")).toBe("2026-10-19");
      expect(weekOf("2026-10-26")).toBe("2026-10-26");
    }
  });
});

describe("addDays", () => {
  it("counts calendar days", () => {
    expect(addDays("2026-12-28", 6)).toBe("2027-01-03");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("deviceTimeZone", () => {
  it("names a zone that a calendar accepts", () => {
    expect(() => createCalendar(deviceTimeZone(), MONDAY)).not.toThrow();
  });
});
