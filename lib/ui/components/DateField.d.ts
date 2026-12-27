import { type SlotProps } from "../theme/slots.js";
import { type Weekday } from "../utils/dateOnly.js";
import { type PickerFieldProps } from "./PickerField.js";
/** Room for a calendar in a popover. */
export declare const calendarPanelSize: {
    minWidth: number;
    maxHeight: number;
};
export type DateFieldProps = SlotProps<"DateField"> & PickerFieldProps & {
    /** `YYYY-MM-DD`, with no time and no time zone. */
    value: string | null;
    onValueChange: (value: string | null) => void;
    min?: string;
    max?: string;
    /** Your server's date. Defaults to today on this device. */
    today?: string;
    weekStartsOn?: Weekday;
    /** Adds buttons for the day before and the day after. */
    stepper?: boolean;
};
/** One calendar date. It works in Expo Go, because it needs no native module. */
export declare const DateField: ({ value, onValueChange, min, max, today, weekStartsOn, stepper, styles: slotStyles, style, ...field }: DateFieldProps) => import("react").JSX.Element;
