/**
 * Calendar dates as `YYYY-MM-DD` and clock times as `HH:mm`. Neither has a time
 * zone, so nothing here reads one. `new Date("2026-03-12")` means midnight in
 * UTC, which is still March 11 in New York. Use these functions instead.
 */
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
];
export const weekdayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
];
const pad = (value, length = 2) => String(value).padStart(length, "0");
/** Whole days since 1970. UTC days all last 24 hours, so clock changes do not matter. */
const toDayNumber = ({ year, month, day }) => {
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    return date.getTime() / msPerDay;
};
const fromDayNumber = (dayNumber) => {
    const date = new Date(dayNumber * msPerDay);
    const year = date.getUTCFullYear();
    if (!Number.isFinite(year) || year < 0 || year > 9999)
        throw new RangeError("The date is outside the years 0000 to 9999.");
    return `${pad(year, 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};
/** The parts of a real `YYYY-MM-DD` date, or null for anything else. */
export const parseDateOnly = (text) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!match)
        return null;
    const parts = {
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3]),
    };
    // February 30 rolls over to March, so it does not come back the same.
    return fromDayNumberOrNull(parts) === text ? parts : null;
};
const fromDayNumberOrNull = (parts) => {
    try {
        return fromDayNumber(toDayNumber(parts));
    }
    catch {
        return null;
    }
};
export const isDateOnly = (text) => parseDateOnly(text) !== null;
const readDay = (date) => {
    const parts = parseDateOnly(date);
    if (!parts)
        throw new RangeError(`Expected a YYYY-MM-DD date, received "${date}".`);
    return parts;
};
/**
 * Today on this device's own calendar. When "today" must match your server or a
 * job site, pass that date to the components instead.
 */
export const getToday = (now = new Date()) => `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
export const addDays = (date, days) => fromDayNumber(toDayNumber(readDay(date)) + days);
/** Keeps the day of the month, or uses the last day of a shorter month. */
export const addMonths = (date, months) => {
    const { year, month, day } = readDay(date);
    const index = year * 12 + (month - 1) + months;
    const target = { year: Math.floor(index / 12), month: (index % 12) + 1 };
    return fromDayNumber(toDayNumber({
        ...target,
        day: Math.min(day, getDaysInMonth(target.year, target.month)),
    }));
};
const getDaysInMonth = (year, month) => toDayNumber({ year, month: month + 1, day: 1 }) -
    toDayNumber({ year, month, day: 1 });
/** Days from `start` to `end`. Negative when `end` is earlier. */
export const getDaysBetween = (start, end) => toDayNumber(readDay(end)) - toDayNumber(readDay(start));
/** For `sort`. Negative when `a` is earlier. */
export const compareDates = (a, b) => a < b ? -1 : a > b ? 1 : 0;
/** Works for dates and for times, because both sort as text. */
export const isWithinBounds = (value, { min, max }) => (min === undefined || value >= min) && (max === undefined || value <= max);
export const clampDate = (date, { min, max }) => {
    if (min !== undefined && date < min)
        return min;
    return max !== undefined && date > max ? max : date;
};
export const getWeekday = (date) => {
    // Day 0, January 1 1970, was a Thursday.
    const weekday = (toDayNumber(readDay(date)) + 4) % 7;
    return ((weekday + 7) % 7);
};
export const startOfMonth = (date) => `${date.slice(0, 7)}-01`;
export const endOfMonth = (date) => {
    const { year, month } = readDay(date);
    return `${date.slice(0, 7)}-${pad(getDaysInMonth(year, month))}`;
};
export const startOfWeek = (date, weekStartsOn = 0) => addDays(date, -((getWeekday(date) - weekStartsOn + 7) % 7));
/** Six weeks of dates that cover the month, so every month is as tall. */
export const getMonthGrid = (date, weekStartsOn = 0) => {
    const first = startOfWeek(startOfMonth(date), weekStartsOn);
    return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day)));
};
/**
 * `medium` is "Mar 12, 2026", `short` is "Mar 12", `long` is "Thursday, March 12,
 * 2026" and `month` is "March 2026". Text that is not a date comes back as it is.
 */
export const formatDateOnly = (date, style = "medium") => {
    const parts = parseDateOnly(date);
    if (!parts)
        return date;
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
export const parseTimeOnly = (text) => {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text);
    return match && { hours: Number(match[1]), minutes: Number(match[2]) };
};
export const isTimeOnly = (text) => parseTimeOnly(text) !== null;
/** "14:05" as "2:05 PM". Text that is not a time comes back as it is. */
export const formatTimeOnly = (time) => {
    const parts = parseTimeOnly(time);
    if (!parts)
        return time;
    const { hours, minutes } = parts;
    return `${hours % 12 || 12}:${pad(minutes)} ${hours < 12 ? "AM" : "PM"}`;
};
/** Every time in a day at this step from midnight, within the limits. */
export const getTimeOptions = ({ stepMinutes = 15, ...bounds } = {}) => {
    const step = Math.max(1, Math.floor(stepMinutes) || 1);
    return Array.from({ length: Math.ceil(minutesPerDay / step) }, (_, index) => {
        const minutes = index * step;
        return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
    }).filter((time) => isWithinBounds(time, bounds));
};
export const anyDate = { start: null, end: null };
export const isSameRange = (a, b) => a.start === b.start && a.end === b.end;
export const isInDateRange = (date, { start, end }) => isWithinBounds(date, { min: start ?? undefined, max: end ?? undefined });
/** Puts the earlier day first. */
export const orderRange = ({ start, end }) => start !== null && end !== null && end < start
    ? { start: end, end: start }
    : { start, end };
/** The last `days` days, with today as the final one. */
export const getRollingRange = (today, days) => ({ start: addDays(today, 1 - days), end: today });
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
];
const isWholeMonth = (start, end) => start === startOfMonth(start) && end === endOfMonth(start);
/**
 * The range just before (-1) or after (1). A calendar month moves to the next
 * month, and any other range by its own length. Null when a side is open.
 *
 * With `days` it moves by that many days instead, and an open side stays open.
 */
export const shiftDateRange = ({ start, end }, direction, days) => {
    if (days !== undefined) {
        if (start === null && end === null)
            return null;
        const move = (date) => date === null ? null : addDays(date, days * direction);
        return { start: move(start), end: move(end) };
    }
    if (start === null || end === null)
        return null;
    if (isWholeMonth(start, end)) {
        const next = addMonths(start, direction);
        return { start: next, end: endOfMonth(next) };
    }
    const length = (getDaysBetween(start, end) + 1) * direction;
    return { start: addDays(start, length), end: addDays(end, length) };
};
/** Such as "Mar 1 – Mar 31, 2026", "From Mar 1, 2026" or "Any date". */
export const formatDateRange = ({ start, end }) => {
    if (start === null && end === null)
        return "Any date";
    if (end === null)
        return `From ${formatDateOnly(start ?? "")}`;
    if (start === null)
        return `Until ${formatDateOnly(end)}`;
    if (start === end)
        return formatDateOnly(start);
    const sameYear = start.slice(0, 4) === end.slice(0, 4);
    return `${formatDateOnly(start, sameYear ? "short" : "medium")} – ${formatDateOnly(end)}`;
};
/** One text value for a URL or a filter, such as "2026-03-01..2026-03-31". */
export const encodeDateRange = ({ start, end }) => start === null && end === null ? "" : `${start ?? ""}..${end ?? ""}`;
/** Reads `encodeDateRange` text. Bad or missing text means any date. */
export const decodeDateRange = (text) => {
    const [start = "", end = "", ...rest] = (text ?? "").split("..");
    const isReadable = [start, end].every((date) => date === "" || isDateOnly(date));
    return isReadable && rest.length === 0 && (start || end)
        ? orderRange({ start: start || null, end: end || null })
        : anyDate;
};
