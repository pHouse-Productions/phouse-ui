import { type SlotProps } from "../theme/slots.js";
import type { IconComponent } from "./icon.js";
export type SegmentOption<Value extends string> = {
    value: Value;
    label: string;
    icon?: IconComponent;
};
export type SegmentedControlProps<Value extends string> = SlotProps<"SegmentedControl"> & {
    options: readonly SegmentOption<Value>[];
    value: Value;
    onValueChange: (value: Value) => void;
    "aria-label": string;
    size?: "sm" | "md" | "toolbar";
    /** Shows only the icons. The labels still name the segments. */
    iconOnly?: boolean;
    /** Splits the available width evenly between segments. */
    fullWidth?: boolean;
};
/** Switches one view between two to five short, mutually exclusive options. */
export declare const SegmentedControl: <Value extends string>({ options, value, onValueChange, "aria-label": ariaLabel, size, fullWidth, iconOnly, styles: slotStyles, style, }: SegmentedControlProps<Value>) => import("react").JSX.Element;
