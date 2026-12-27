import { type SlotProps } from "../theme/slots.js";
import { type FieldProps } from "./Field.js";
export type RadioOption<Value extends string = string> = {
    value: Value;
    label: string;
    description?: string;
    disabled?: boolean;
    testID?: string;
};
export type RadioGroupProps<Value extends string = string> = SlotProps<"RadioGroup"> & FieldProps & {
    options: readonly RadioOption<Value>[];
    value?: Value | null;
    onValueChange?: (value: Value) => void;
    onChange?: (value: Value) => void;
    orientation?: "vertical" | "horizontal";
    disabled?: boolean;
    "aria-label"?: string;
    testID?: string;
};
/** Single-choice list with roving keyboard navigation. */
export declare const RadioGroup: <Value extends string = string>({ options, value, onValueChange, onChange, orientation, disabled, label, helperText, error, required, "aria-label": ariaLabel, testID, styles: slotStyles, style, }: RadioGroupProps<Value>) => import("react").JSX.Element;
