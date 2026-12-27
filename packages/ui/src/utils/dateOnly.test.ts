import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addDays,
  addMonths,
  clampDate,
  compareDates,
  dateRangePresets,
  decodeDateRange,
  encodeDateRange,
  endOfMonth,
  formatDateOnly,
  formatDateRange,
  formatTimeOnly,
  getDaysBetween,
  getMonthGrid,
  getTimeOptions,
  getToday,
  getWeekday,
  isDateOnly,
  isInDateRange,
  isTimeOnly,
  parseDateOnly,
  shiftDateRange,
  startOfWeek,
} from "./dateOnly";

const rangeOf = (id: string, today: string, weekStartsOn?: 0 | 1) =>
  dateRangePresets
    .find((preset) => preset.id === id)
    ?.getRange(today, weekStartsOn);

// Far-apart zones, each side of UTC, and two with clock changes.
describe.each([
  "Pacific/Kiritimati",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "UTC",
])("in %s", (zone) => {
  beforeEach(() => vi.stubEnv("TZ", zone));
  afterEach(() => vi.unstubAllEnvs());

  it("steps over both clock changes without losing or repeating a day", () => {
    // US and UK changes in 2026: Mar 8, Mar 29, Oct 25 and Nov 1.
    for (const date of [
      "2026-03-08",
      "2026-03-29",
      "2026-10-25",
      "2026-11-01",
    ]) {
      expect(addDays(addDays(date, -1), 1)).toBe(date);
      expect(getDaysBetween(addDays(date, -1), addDays(date, 1))).toBe(2);
    }
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
    expect(addDays("2026-11-01", 1)).toBe("2026-11-02");
  });

  it("formats the date it was given", () => {
    expect(formatDateOnly("2026-03-12")).toBe("Mar 12, 2026");
    expect(formatDateOnly("2026-03-12", "long")).toBe(
      "Thursday, March 12, 2026",
    );
  });
});

describe("dates", () => {
  it.each(["2024-02-29", "2000-02-29", "2026-12-31", "0099-01-01"])(
    "accepts %s",
    (date) => expect(isDateOnly(date)).toBe(true),
  );

  it.each([
    "2026-02-29",
    "1900-02-29",
    "2026-13-01",
    "2026-00-10",
    "2026-04-31",
    "2026-4-1",
    "2026-03-12T00:00:00Z",
    " 2026-03-12",
    "",
  ])("rejects %j", (date) => expect(parseDateOnly(date)).toBeNull());

  it("throws on arithmetic with a bad date", () => {
    expect(() => addDays("soon", 1)).toThrow(RangeError);
    expect(() => addDays("9999-12-31", 1)).toThrow(RangeError);
  });

  it("handles leap years and year ends", () => {
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2024-02-29", 1)).toBe("2024-03-01");
    expect(addDays("2025-02-28", 1)).toBe("2025-03-01");
    expect(addDays("2025-12-31", 1)).toBe("2026-01-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(getDaysBetween("2024-01-01", "2025-01-01")).toBe(366);
  });

  it("keeps a month step inside the month", () => {
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonths("2025-01-31", 1)).toBe("2025-02-28");
    expect(addMonths("2025-12-15", 1)).toBe("2026-01-15");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
    expect(addMonths("2024-02-29", 12)).toBe("2025-02-28");
    expect(endOfMonth("2025-12-05")).toBe("2025-12-31");
  });

  it("compares and clamps", () => {
    expect(["2026-02-01", "2025-12-31"].sort(compareDates)[0]).toBe(
      "2025-12-31",
    );
    const bounds = { min: "2026-01-05", max: "2026-01-10" };
    expect(clampDate("2026-01-01", bounds)).toBe("2026-01-05");
    expect(clampDate("2026-01-07", bounds)).toBe("2026-01-07");
    expect(clampDate("2026-02-01", bounds)).toBe("2026-01-10");
  });

  it("finds weekdays, also before 1970", () => {
    expect(getWeekday("2026-03-12")).toBe(4);
    expect(getWeekday("1969-12-28")).toBe(0);
    expect(startOfWeek("2026-03-12")).toBe("2026-03-08");
    expect(startOfWeek("2026-03-08", 1)).toBe("2026-03-02");
  });

  it("lays a month out in six weeks", () => {
    const weeks = getMonthGrid("2026-03-12");
    expect(weeks).toHaveLength(6);
    expect(weeks[0]?.[0]).toBe("2026-03-01");
    expect(weeks[5]?.[6]).toBe("2026-04-11");
  });

  it("reads today from the device's calendar, not from UTC", () => {
    vi.stubEnv("TZ", "America/New_York");
    // Already March 13 in UTC.
    expect(getToday(new Date("2026-03-13T02:00:00Z"))).toBe("2026-03-12");
    vi.unstubAllEnvs();
  });
});

describe("times", () => {
  it.each([
    ["00:00", "12:00 AM"],
    ["09:30", "9:30 AM"],
    ["12:00", "12:00 PM"],
    ["14:05", "2:05 PM"],
    ["23:59", "11:59 PM"],
  ])("shows %s as %s", (time, label) =>
    expect(formatTimeOnly(time)).toBe(label),
  );

  it("never writes dots in AM or PM", () => {
    for (const time of getTimeOptions({ stepMinutes: 1 }))
      expect(formatTimeOnly(time)).toMatch(/^\d{1,2}:\d{2} (AM|PM)$/);
  });

  it.each(["24:00", "9:30", "09:60", "09:30:00", "9:30 AM", ""])(
    "rejects %j",
    (time) => expect(isTimeOnly(time)).toBe(false),
  );

  it("lists the steps within the limits", () => {
    expect(getTimeOptions()).toHaveLength(96);
    expect(
      getTimeOptions({ stepMinutes: 30, min: "08:10", max: "09:30" }),
    ).toEqual(["08:30", "09:00", "09:30"]);
  });
});

describe("ranges", () => {
  it("works out presets from the server's today", () => {
    expect(rangeOf("last7Days", "2026-01-03")).toEqual({
      start: "2025-12-28",
      end: "2026-01-03",
    });
    expect(rangeOf("last30Days", "2024-03-01")).toEqual({
      start: "2024-02-01",
      end: "2024-03-01",
    });
    expect(rangeOf("thisMonth", "2024-02-10")).toEqual({
      start: "2024-02-01",
      end: "2024-02-29",
    });
    expect(rangeOf("thisWeek", "2026-03-12", 1)).toEqual({
      start: "2026-03-09",
      end: "2026-03-15",
    });
    expect(rangeOf("fromToday", "2026-03-12")).toEqual({
      start: "2026-03-12",
      end: null,
    });
  });

  it("includes both ends, and leaves an open side open", () => {
    const march = { start: "2026-03-01", end: "2026-03-31" };
    expect(isInDateRange("2026-03-01", march)).toBe(true);
    expect(isInDateRange("2026-03-31", march)).toBe(true);
    expect(isInDateRange("2026-04-01", march)).toBe(false);
    expect(
      isInDateRange("2030-01-01", { start: "2026-03-01", end: null }),
    ).toBe(true);
  });

  it("steps a month by a month and other ranges by their length", () => {
    expect(
      shiftDateRange({ start: "2026-01-01", end: "2026-01-31" }, 1),
    ).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(
      shiftDateRange({ start: "2026-03-06", end: "2026-03-12" }, -1),
    ).toEqual({ start: "2026-02-27", end: "2026-03-05" });
    expect(shiftDateRange({ start: "2026-03-06", end: null }, 1)).toBeNull();
  });

  it("describes a range", () => {
    expect(formatDateRange({ start: null, end: null })).toBe("Any date");
    expect(formatDateRange({ start: "2026-03-01", end: null })).toBe(
      "From Mar 1, 2026",
    );
    expect(formatDateRange({ start: null, end: "2026-03-01" })).toBe(
      "Until Mar 1, 2026",
    );
    expect(formatDateRange({ start: "2026-03-01", end: "2026-03-31" })).toBe(
      "Mar 1 – Mar 31, 2026",
    );
    expect(formatDateRange({ start: "2025-12-30", end: "2026-01-02" })).toBe(
      "Dec 30, 2025 – Jan 2, 2026",
    );
  });

  it("survives a trip through a URL", () => {
    for (const range of [
      { start: "2026-03-01", end: "2026-03-31" },
      { start: "2026-03-01", end: null },
      { start: null, end: "2026-03-31" },
      { start: null, end: null },
    ])
      expect(decodeDateRange(encodeDateRange(range))).toEqual(range);
    expect(decodeDateRange("2026-02-30..")).toEqual({ start: null, end: null });
    expect(decodeDateRange(undefined)).toEqual({ start: null, end: null });
  });
});
