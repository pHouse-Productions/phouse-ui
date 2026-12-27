import { type SlotProps } from "../theme/slots.js";
import { type DateRangeValue, type Weekday } from "../utils/dateOnly.js";
export type CalendarProps = SlotProps<"Calendar"> & {
    /** The marked day as `YYYY-MM-DD`. */
    value: string | null;
    onValueChange: (date: string) => void;
    /** Shades these days. The two ends are marked like `value`. */
    range?: DateRangeValue;
    min?: string;
    max?: string;
    /** Your server's date. Defaults to today on this device. */
    today?: string;
    /** 0 is Sunday, the default. */
    weekStartsOn?: Weekday;
    /** Moves keyboard focus to the marked day on mount. */
    autoFocus?: boolean;
};
/**
 * One month of days. Arrow keys move a day or a week, Page Up and Page Down move
 * a month, and Home and End go to the ends of the week.
 */
export declare const Calendar: ({ value, onValueChange, range, min, max, today, weekStartsOn, autoFocus, styles: slotStyles, style, }: CalendarProps) => import("react").JSX.Element;
