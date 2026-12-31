import { type SlotProps } from "../theme/slots.js";
export type CheckboxProps = SlotProps<"Checkbox"> & {
    label: string;
    description?: string;
    /** Hides the label. Screen readers still say it. */
    hideLabel?: boolean;
    /** Help under the label, which screen readers say after it. */
    hint?: string;
    checked: boolean;
    /** Shows a dash for "some of them". A press still reports `!checked`. */
    indeterminate?: boolean;
    onCheckedChange: (checked: boolean) => void;
    disabled?: boolean;
    /** `danger` marks acknowledgements that unlock a destructive action. */
    tone?: "default" | "danger";
    testID?: string;
};
export declare const Checkbox: ({ label, description, hideLabel, hint, checked, indeterminate, onCheckedChange, disabled, tone, testID, styles: slotStyles, style, }: CheckboxProps) => import("react").JSX.Element;
