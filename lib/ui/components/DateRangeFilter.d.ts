import { type SlotProps, type SlotResolver } from "../theme/slots.js";
import { type DateRangePreset, type DateRangeValue, type Weekday } from "../utils/dateOnly.js";
import { type PickerFieldProps } from "./PickerField.js";
type RangeOptions = {
    value: DateRangeValue;
    onValueChange: (value: DateRangeValue) => void;
    /** Quick ranges. Defaults to `dateRangePresets`. Pass `[]` for none. */
    presets?: readonly DateRangePreset[];
    min?: string;
    max?: string;
    /** Your server's date. Defaults to today on this device. */
    today?: string;
    weekStartsOn?: Weekday;
};
export type DateRangeFilterProps = SlotProps<"DateRangeFilter"> & Omit<PickerFieldProps, "required"> & RangeOptions & {
    /**
     * `range` picks two days, and either side can stay open. `day` picks one day,
     * as `start` and `end`. `anchor` picks a first day and leaves the end open,
     * for a schedule that starts there.
     */
    mode?: "range" | "day" | "anchor";
    /** Buttons that move to the range before and after. Defaults to true. */
    stepper?: boolean;
    /**
     * Days each of those buttons moves by, such as 7. Defaults to one day for `day` and
     * `anchor`, and for `range` to its own length or a whole month. With it, a range with
     * one open side can move too.
     */
    stepDays?: number;
};
export declare const DateRangeFilter: ({ mode, value, onValueChange, presets, min, max, today, weekStartsOn, stepper, stepDays, styles: slotStyles, style, ...field }: DateRangeFilterProps) => import("react").JSX.Element;
/** Room for the panel in a popover, with or without the preset column. */
export declare const getRangePanelSize: (hasPresets: boolean) => {
    minWidth: number;
    maxHeight: number;
};
/** A range in words: its preset's name, or its days. Null for any date. */
export declare const describeDateRange: (value: DateRangeValue, presets?: readonly DateRangePreset[], today?: string, weekStartsOn?: Weekday) => string | null;
/** Presets, the two ends and a calendar. A `FilterBar` facet uses it too. */
export declare const DateRangePanel: ({ value, onValueChange, presets, min, max, today, weekStartsOn, slot, beside, }: RangeOptions & {
    slot: SlotResolver<"DateRangeFilter">;
    /** Puts the presets in a column next to the calendar. */
    beside: boolean;
}) => import("react").JSX.Element;
export {};
