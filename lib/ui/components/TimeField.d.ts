import { type SlotProps } from "../theme/slots.js";
import { type PickerFieldProps } from "./PickerField.js";
export type TimeFieldProps = SlotProps<"TimeField"> & PickerFieldProps & {
    /** 24-hour `HH:mm`. People see "2:05 PM". */
    value: string | null;
    onValueChange: (value: string | null) => void;
    /** Minutes between choices. Defaults to 15. */
    stepMinutes?: number;
    min?: string;
    max?: string;
    /** Where the list opens while the field is empty. Defaults to "09:00". */
    startAt?: string;
};
/** One time of day, picked from a list. */
export declare const TimeField: ({ value, onValueChange, stepMinutes, min, max, startAt, styles: slotStyles, style, ...field }: TimeFieldProps) => import("react").JSX.Element;
