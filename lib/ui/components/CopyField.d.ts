import { type SlotProps } from "../theme/slots.js";
import { type FieldProps } from "./Field.js";
export type CopyFieldProps = SlotProps<"CopyField"> & FieldProps & {
    value: string;
    monospace?: boolean;
    masked?: boolean;
    revealable?: boolean;
    defaultRevealed?: boolean;
    /**
     * Runs after the field's own try. Copy the value here where `copied` is false, such
     * as with a phone's clipboard module, and return false when that fails too. On iOS and
     * Android the Copy button only shows with this, or with `clipboard` on `UIProvider`.
     */
    onCopy?: (value: string, context: {
        copied: boolean;
    }) => void | boolean | Promise<void | boolean>;
    copyLabel?: string;
    copiedLabel?: string;
    copiedDurationMs?: number;
    "aria-label"?: string;
    testID?: string;
};
/** Read-only value box with one-click copy and optional masking. */
export declare const CopyField: ({ value, monospace, masked, revealable, defaultRevealed, onCopy, copyLabel, copiedLabel, copiedDurationMs, label, helperText, error, required, "aria-label": ariaLabel, testID, styles: slotStyles, style, }: CopyFieldProps) => import("react").JSX.Element;
