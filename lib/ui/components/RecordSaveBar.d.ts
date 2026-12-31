import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
export type RecordSaveBarProps = SlotProps<"RecordSaveBar"> & {
    /** Draws nothing while false. */
    dirty: boolean;
    onSave: () => void;
    onDiscard: () => void;
    /** The save is running. */
    busy?: boolean;
    /** Turns both buttons off while something else is running. */
    disabled?: boolean;
    /** Why it cannot be saved yet. Turns Save off and shows this reason. */
    blocked?: string;
    /** Beside the buttons, such as a total. */
    summary?: ReactNode;
    /** Defaults to "Save changes". */
    saveLabel?: string;
    /** Defaults to "Discard". */
    discardLabel?: string;
    testID?: string;
};
/** Save and Discard, only while a record has unsaved edits. */
export declare const RecordSaveBar: ({ dirty, onSave, onDiscard, busy, disabled, blocked, summary, saveLabel, discardLabel, testID, styles: slotStyles, style, }: RecordSaveBarProps) => import("react").JSX.Element | null;
