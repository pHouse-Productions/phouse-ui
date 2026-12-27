/**
 * Calendar dates as `YYYY-MM-DD` and clock times as `HH:mm`. Neither has a time
 * zone, so nothing here reads one. `new Date("2026-03-12")` means midnight in
 * UTC, which is still March 11 in New York. Use these functions instead.
 */
type CalendarDay = {
    year: number;
    month: number;
    day: number;
};
type ClockTime = {
    hours: number;
    minutes: number;
};
export declare const monthNames: readonly ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export declare const weekdayNames: readonly ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** 0 is Sunday, as in `Date.getDay`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** The parts of a real `YYYY-MM-DD` date, or null for anything else. */
export declare const parseDateOnly: (text: string) => CalendarDay | null;
export declare const isDateOnly: (text: string) => boolean;
/**
 * Today on this device's own calendar. When "today" must match your server or a
 * job site, pass that date to the components instead.
 */
export declare const getToday: (now?: Date) => string;
export declare const addDays: (date: string, days: number) => string;
/** Keeps the day of the month, or uses the last day of a shorter month. */
export declare const addMonths: (date: string, months: number) => string;
/** Days from `start` to `end`. Negative when `end` is earlier. */
export declare const getDaysBetween: (start: string, end: string) => number;
/** For `sort`. Negative when `a` is earlier. */
export declare const compareDates: (a: string, b: string) => number;
/** Limits for dates or for times. Both ends are allowed values. */
export type Bounds = {
    min?: string;
    max?: string;
};
/** Works for dates and for times, because both sort as text. */
export declare const isWithinBounds: (value: string, { min, max }: Bounds) => boolean;
export declare const clampDate: (date: string, { min, max }: Bounds) => string;
export declare const getWeekday: (date: string) => Weekday;
export declare const startOfMonth: (date: string) => string;
export declare const endOfMonth: (date: string) => string;
export declare const startOfWeek: (date: string, weekStartsOn?: Weekday) => string;
/** Six weeks of dates that cover the month, so every month is as tall. */
export declare const getMonthGrid: (date: string, weekStartsOn?: Weekday) => string[][];
/**
 * `medium` is "Mar 12, 2026", `short` is "Mar 12", `long` is "Thursday, March 12,
 * 2026" and `month` is "March 2026". Text that is not a date comes back as it is.
 */
export declare const formatDateOnly: (date: string, style?: "short" | "medium" | "long" | "month") => string;
/** The parts of a 24-hour `HH:mm` time, or null for anything else. */
export declare const parseTimeOnly: (text: string) => ClockTime | null;
export declare const isTimeOnly: (text: string) => boolean;
/** "14:05" as "2:05 PM". Text that is not a time comes back as it is. */
export declare const formatTimeOnly: (time: string) => string;
/** Every time in a day at this step from midnight, within the limits. */
export declare const getTimeOptions: ({ stepMinutes, ...bounds }?: Bounds & {
    stepMinutes?: number;
}) => string[];
/** Both days count. A null end leaves that side open. */
export type DateRangeValue = Readonly<{
    start: string | null;
    end: string | null;
}>;
export declare const anyDate: DateRangeValue;
export declare const isSameRange: (a: DateRangeValue, b: DateRangeValue) => boolean;
export declare const isInDateRange: (date: string, { start, end }: DateRangeValue) => boolean;
/** Puts the earlier day first. */
export declare const orderRange: ({ start, end }: DateRangeValue) => DateRangeValue;
export type DateRangePreset = Readonly<{
    id: string;
    label: string;
    getRange: (today: string, weekStartsOn?: Weekday) => DateRangeValue;
}>;
/** The last `days` days, with today as the final one. */
export declare const getRollingRange: (today: string, days: number) => DateRangeValue;
export declare const dateRangePresets: readonly [{
    readonly id: "today";
    readonly label: "Today";
    readonly getRange: (today: string) => {
        start: string;
        end: string;
    };
}, {
    readonly id: "thisWeek";
    readonly label: "This week";
    readonly getRange: (today: string, weekStartsOn: Weekday | undefined) => {
        start: string;
        end: string;
    };
}, {
    readonly id: "thisMonth";
    readonly label: "This month";
    readonly getRange: (today: string) => {
        start: string;
        end: string;
    };
}, {
    readonly id: "last7Days";
    readonly label: "Last 7 days";
    readonly getRange: (today: string) => Readonly<{
        start: string | null;
        end: string | null;
    }>;
}, {
    readonly id: "last30Days";
    readonly label: "Last 30 days";
    readonly getRange: (today: string) => Readonly<{
        start: string | null;
        end: string | null;
    }>;
}, {
    readonly id: "fromToday";
    readonly label: "From today";
    readonly getRange: (today: string) => {
        start: string;
        end: null;
    };
}, {
    readonly id: "untilToday";
    readonly label: "Until today";
    readonly getRange: (today: string) => {
        start: null;
        end: string;
    };
}];
/**
 * The range just before (-1) or after (1). A calendar month moves to the next
 * month, and any other range by its own length. Null when a side is open.
 *
 * With `days` it moves by that many days instead, and an open side stays open.
 */
export declare const shiftDateRange: ({ start, end }: DateRangeValue, direction: 1 | -1, days?: number) => DateRangeValue | null;
/** Such as "Mar 1 – Mar 31, 2026", "From Mar 1, 2026" or "Any date". */
export declare const formatDateRange: ({ start, end }: DateRangeValue) => string;
/** One text value for a URL or a filter, such as "2026-03-01..2026-03-31". */
export declare const encodeDateRange: ({ start, end }: DateRangeValue) => string;
/** Reads `encodeDateRange` text. Bad or missing text means any date. */
export declare const decodeDateRange: (text: string | undefined) => DateRangeValue;
export {};
