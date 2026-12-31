import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import type { IconComponent } from "./icon.js";
/** A second way to save, such as "Save and send". */
export type RecordSecondarySave = {
    label: string;
    onPress: () => void;
    /** This save is running. It shows the spinner, and the other buttons turn off. */
    busy?: boolean;
    /** Why this one cannot run yet. Turns it off and shows this reason. */
    blocked?: string;
    disabled?: boolean;
    icon?: IconComponent;
    /** Defaults to "record-save-secondary". */
    testID?: string;
};
export type RecordSaveBarProps = SlotProps<"RecordSaveBar"> & {
    /** Draws nothing while false. */
    dirty: boolean;
    onSave: () => void;
    onDiscard: () => void;
    /** The save is running. */
    busy?: boolean;
    /** Turns every button off while something else is running. */
    disabled?: boolean;
    /** Why it cannot be saved yet. Turns Save off and shows this reason. */
    blocked?: string;
    /** A second save button, beside the main one. It has its own `blocked` reason. */
    secondarySave?: RecordSecondarySave;
    /** Beside the buttons, such as a total. */
    summary?: ReactNode;
    /** Defaults to "Save changes". */
    saveLabel?: string;
    /** Defaults to "Discard". */
    discardLabel?: string;
    testID?: string;
};
/** Save and Discard, only while a record has unsaved edits. */
export declare const RecordSaveBar: ({ dirty, onSave, onDiscard, busy, disabled, blocked, secondarySave, summary, saveLabel, discardLabel, testID, styles: slotStyles, style, }: RecordSaveBarProps) => import("react").JSX.Element | null;
