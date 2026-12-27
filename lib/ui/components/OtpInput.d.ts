import { type Ref } from "react";
import { type TextInputInstance } from "react-native";
import { type SlotProps } from "../theme/slots.js";
export type OtpInputProps = SlotProps<"OtpInput"> & {
    /** Number of digits. Defaults to 6. */
    length?: number;
    /**
     * The shortest whole code, when some codes are shorter than `length`. Enter then runs
     * `onComplete` from this many digits. Nothing can tell when a shorter code is done, so
     * also show a button. Defaults to `length`.
     */
    minLength?: number;
    /** The digits so far, without spaces. */
    value: string;
    onValueChange: (value: string) => void;
    /**
     * Runs once when the last digit arrives. The same code does not run it again
     * until the field has been empty.
     */
    onComplete?: (code: string) => void;
    label?: string;
    helperText?: string;
    /** Marks the boxes red. An `error` does this too. */
    invalid?: boolean;
    error?: string;
    disabled?: boolean;
    autoFocus?: boolean;
    /** Names the field when there is no `label`. */
    "aria-label"?: string;
    testID?: string;
    ref?: Ref<TextInputInstance>;
};
/**
 * Boxes for an emailed or texted code. One real text field lies over them, so the
 * phone can fill in the whole code, and paste works everywhere.
 */
export declare const OtpInput: ({ length, minLength, value, onValueChange, onComplete, label, helperText, error, invalid, disabled, autoFocus, "aria-label": ariaLabel, testID, styles: slotStyles, style, ref, }: OtpInputProps) => import("react").JSX.Element;
