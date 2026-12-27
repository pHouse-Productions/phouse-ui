/**
 * Calendar dates as `YYYY-MM-DD` and clock times as `HH:mm`. Neither has a time
 * zone, so nothing here reads one. `new Date("2026-03-12")` means midnight in
 * UTC, which is still March 11 in New York. Use these functions instead.
 */

type CalendarDay = { year: number; month: number; day: number };
type ClockTime = { hours: number; minutes: number };

const msPerDay = 86_400_000;
const minutesPerDay = 24 * 60;

export const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
export const weekdayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
/** 0 is Sunday, as in `Date.getDay`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/** Whole days since 1970. UTC days all last 24 hours, so clock changes do not matter. */
const toDayNumber = ({ year, month, day }: CalendarDay): number => {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getTime() / msPerDay;
};

const fromDayNumber = (dayNumber: number): string => {
  const date = new Date(dayNumber * msPerDay);
  const year = date.getUTCFullYear();
  if (!Number.isFinite(year) || year < 0 || year > 9999)
    throw new RangeError("The date is outside the years 0000 to 9999.");
  return `${pad(year, 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

/** The parts of a real `YYYY-MM-DD` date, or null for anything else. */
export const parseDateOnly = (text: string): CalendarDay | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return null;
  const parts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
  // February 30 rolls over to March, so it does not come back the same.
  return fromDayNumberOrNull(parts) === text ? parts : null;
};

const fromDayNumberOrNull = (parts: CalendarDay): string | null => {
  try {
    return fromDayNumber(toDayNumber(parts));
  } catch {
    return null;
  }
};

export const isDateOnly = (text: string): boolean =>
  parseDateOnly(text) !== null;

const readDay = (date: string): CalendarDay => {
  const parts = parseDateOnly(date);
  if (!parts)
    throw new RangeError(`Expected a YYYY-MM-DD date, received "${date}".`);
  return parts;
};

/**
 * Today on this device's own calendar. When "today" must match your server or a
 * job site, pass that date to the components instead.
 */
export const getToday = (now: Date = new Date()): string =>
  `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

export const addDays = (date: string, days: number): string =>
  fromDayNumber(toDayNumber(readDay(date)) + days);

/** Keeps the day of the month, or uses the last day of a shorter month. */
export const addMonths = (date: string, months: number): string => {
  const { year, month, day } = readDay(date);
  const index = year * 12 + (month - 1) + months;
  const target = { year: Math.floor(index / 12), month: (index % 12) + 1 };
  return fromDayNumber(
    toDayNumber({
      ...target,
      day: Math.min(day, getDaysInMonth(target.year, target.month)),
    }),
  );
};

const getDaysInMonth = (year: number, month: number): number =>
  toDayNumber({ year, month: month + 1, day: 1 }) -
  toDayNumber({ year, month, day: 1 });

/** Days from `start` to `end`. Negative when `end` is earlier. */
export const getDaysBetween = (start: string, end: string): number =>
  toDayNumber(readDay(end)) - toDayNumber(readDay(start));

/** For `sort`. Negative when `a` is earlier. */
export const compareDates = (a: string, b: string): number =>
  a < b ? -1 : a > b ? 1 : 0;

/** Limits for dates or for times. Both ends are allowed values. */
export type Bounds = { min?: string; max?: string };

/** Works for dates and for times, because both sort as text. */
export const isWithinBounds = (value: string, { min, max }: Bounds): boolean =>
  (min === undefined || value >= min) && (max === undefined || value <= max);

export const clampDate = (date: string, { min, max }: Bounds): string => {
  if (min !== undefined && date < min) return min;
  return max !== undefined && date > max ? max : date;
};

export const getWeekday = (date: string): Weekday => {
  // Day 0, January 1 1970, was a Thursday.
  const weekday = (toDayNumber(readDay(date)) + 4) % 7;
  return ((weekday + 7) % 7) as Weekday;
};

export const startOfMonth = (date: string): string => `${date.slice(0, 7)}-01`;
export const endOfMonth = (date: string): string => {
  const { year, month } = readDay(date);
  return `${date.slice(0, 7)}-${pad(getDaysInMonth(year, month))}`;
};
export const startOfWeek = (date: string, weekStartsOn: Weekday = 0): string =>
  addDays(date, -((getWeekday(date) - weekStartsOn + 7) % 7));

/** Six weeks of dates that cover the month, so every month is as tall. */
export const getMonthGrid = (
  date: string,
  weekStartsOn: Weekday = 0,
): string[][] => {
  const first = startOfWeek(startOfMonth(date), weekStartsOn);
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day)),
  );
};

/**
 * `medium` is "Mar 12, 2026", `short` is "Mar 12", `long` is "Thursday, March 12,
 * 2026" and `month` is "March 2026". Text that is not a date comes back as it is.
 */
export const formatDateOnly = (
  date: string,
  style: "short" | "medium" | "long" | "month" = "medium",
): string => {
  const parts = parseDateOnly(date);
  if (!parts) return date;
  const { year, month, day } = parts;
  const name = monthNames[month - 1] ?? "";
  switch (style) {
    case "short":
      return `${name.slice(0, 3)} ${day}`;
    case "medium":
      return `${name.slice(0, 3)} ${day}, ${year}`;
    case "long":
      return `${weekdayNames[getWeekday(date)]}, ${name} ${day}, ${year}`;
    case "month":
      return `${name} ${year}`;
  }
};

/** The parts of a 24-hour `HH:mm` time, or null for anything else. */
export const parseTimeOnly = (text: string): ClockTime | null => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text);
  return match && { hours: Number(match[1]), minutes: Number(match[2]) };
};

export const isTimeOnly = (text: string): boolean =>
  parseTimeOnly(text) !== null;

/** "14:05" as "2:05 PM". Text that is not a time comes back as it is. */
export const formatTimeOnly = (time: string): string => {
  const parts = parseTimeOnly(time);
  if (!parts) return time;
  const { hours, minutes } = parts;
  return `${hours % 12 || 12}:${pad(minutes)} ${hours < 12 ? "AM" : "PM"}`;
};

/** Every time in a day at this step from midnight, within the limits. */
export const getTimeOptions = ({
  stepMinutes = 15,
  ...bounds
}: Bounds & { stepMinutes?: number } = {}): string[] => {
  const step = Math.max(1, Math.floor(stepMinutes) || 1);
  return Array.from({ length: Math.ceil(minutesPerDay / step) }, (_, index) => {
    const minutes = index * step;
    return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  }).filter((time) => isWithinBounds(time, bounds));
};

/** Both days count. A null end leaves that side open. */
export type DateRangeValue = Readonly<{
  start: string | null;
  end: string | null;
}>;

export const anyDate: DateRangeValue = { start: null, end: null };

export const isSameRange = (a: DateRangeValue, b: DateRangeValue): boolean =>
  a.start === b.start && a.end === b.end;

export const isInDateRange = (
  date: string,
  { start, end }: DateRangeValue,
): boolean =>
  isWithinBounds(date, { min: start ?? undefined, max: end ?? undefined });

/** Puts the earlier day first. */
export const orderRange = ({ start, end }: DateRangeValue): DateRangeValue =>
  start !== null && end !== null && end < start
    ? { start: end, end: start }
    : { start, end };

export type DateRangePreset = Readonly<{
  id: string;
  label: string;
  getRange: (today: string, weekStartsOn?: Weekday) => DateRangeValue;
}>;

/** The last `days` days, with today as the final one. */
export const getRollingRange = (
  today: string,
  days: number,
): DateRangeValue => ({ start: addDays(today, 1 - days), end: today });

export const dateRangePresets = [
  {
    id: "today",
    label: "Today",
    getRange: (today) => ({ start: today, end: today }),
  },
  {
    id: "thisWeek",
    label: "This week",
    getRange: (today, weekStartsOn) => {
      const start = startOfWeek(today, weekStartsOn);
      return { start, end: addDays(start, 6) };
    },
  },
  {
    id: "thisMonth",
    label: "This month",
    getRange: (today) => ({
      start: startOfMonth(today),
      end: endOfMonth(today),
    }),
  },
  {
    id: "last7Days",
    label: "Last 7 days",
    getRange: (today) => getRollingRange(today, 7),
  },
  {
    id: "last30Days",
    label: "Last 30 days",
    getRange: (today) => getRollingRange(today, 30),
  },
  {
    id: "fromToday",
    label: "From today",
    getRange: (today) => ({ start: today, end: null }),
  },
  {
    id: "untilToday",
    label: "Until today",
    getRange: (today) => ({ start: null, end: today }),
  },
] as const satisfies readonly DateRangePreset[];

const isWholeMonth = (start: string, end: string) =>
  start === startOfMonth(start) && end === endOfMonth(start);

/**
 * The range just before (-1) or after (1). A calendar month moves to the next
 * month, and any other range by its own length. Null when a side is open.
 *
 * With `days` it moves by that many days instead, and an open side stays open.
 */
export const shiftDateRange = (
  { start, end }: DateRangeValue,
  direction: 1 | -1,
  days?: number,
): DateRangeValue | null => {
  if (days !== undefined) {
    if (start === null && end === null) return null;
    const move = (date: string | null) =>
      date === null ? null : addDays(date, days * direction);
    return { start: move(start), end: move(end) };
  }
  if (start === null || end === null) return null;
  if (isWholeMonth(start, end)) {
    const next = addMonths(start, direction);
    return { start: next, end: endOfMonth(next) };
  }
  const length = (getDaysBetween(start, end) + 1) * direction;
  return { start: addDays(start, length), end: addDays(end, length) };
};

/** Such as "Mar 1 – Mar 31, 2026", "From Mar 1, 2026" or "Any date". */
export const formatDateRange = ({ start, end }: DateRangeValue): string => {
  if (start === null && end === null) return "Any date";
  if (end === null) return `From ${formatDateOnly(start ?? "")}`;
  if (start === null) return `Until ${formatDateOnly(end)}`;
  if (start === end) return formatDateOnly(start);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return `${formatDateOnly(start, sameYear ? "short" : "medium")} – ${formatDateOnly(end)}`;
};

/** One text value for a URL or a filter, such as "2026-03-01..2026-03-31". */
export const encodeDateRange = ({ start, end }: DateRangeValue): string =>
  start === null && end === null ? "" : `${start ?? ""}..${end ?? ""}`;

/** Reads `encodeDateRange` text. Bad or missing text means any date. */
export const decodeDateRange = (text: string | undefined): DateRangeValue => {
  const [start = "", end = "", ...rest] = (text ?? "").split("..");
  const isReadable = [start, end].every(
    (date) => date === "" || isDateOnly(date),
  );
  return isReadable && rest.length === 0 && (start || end)
    ? orderRange({ start: start || null, end: end || null })
    : anyDate;
};
