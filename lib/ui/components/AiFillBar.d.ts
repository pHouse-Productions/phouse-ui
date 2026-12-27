import { type ReactNode } from "react";
import type { AiFormFill } from "../hooks/useAiFormFill.js";
import { type SlotProps } from "../theme/slots.js";
import type { AiAttachment } from "./aiFillModel.js";
/** What the bar needs, whatever field names the form has. */
type FillState = Pick<AiFormFill, "prompt" | "setPrompt" | "attachments" | "addAttachment" | "removeAttachment" | "canFill" | "isFilling" | "error" | "foundNothing" | "fill" | "retry" | "pendingCount" | "acceptAll" | "discardAll"> & Partial<Pick<AiFormFill, "notices" | "dismissNotice" | "canUndoApply" | "lastAppliedCount" | "undoApply" | "clearUndo" | "turnCount" | "isFollowUp">>;
export type AiFillBarOptions = {
    label?: string;
    placeholder?: string;
    /** Placeholder shown after the first completed turn. */
    followUpPlaceholder?: string;
    /** Submit button label on the first turn. */
    submitLabel?: string;
    /** Submit button label on follow-up turns. */
    followUpSubmitLabel?: string;
    /** Extra controls in the action row, such as a mic or voice dictation slot. */
    composerExtras?: ReactNode;
    /** Buttons that put example text in the box. */
    samples?: readonly {
        label: string;
        prompt: string;
        attachments?: readonly AiAttachment[];
    }[];
    /** Opens your file picker. Resolve to null when someone cancels. */
    onPickAttachment?: () => Promise<AiAttachment | null>;
    /** Stops new requests, for example while the form saves. */
    disabled?: boolean;
};
export type AiFillBarProps = SlotProps<"AiFillBar"> & AiFillBarOptions & {
    /** State from `useAiFormFill`. */
    fill: FillState;
};
/** Turns pasted text into suggested field values. */
export declare const AiFillBar: ({ fill, label, placeholder, followUpPlaceholder, submitLabel, followUpSubmitLabel, composerExtras, samples, onPickAttachment, disabled, styles: slotStyles, style, }: AiFillBarProps) => import("react").JSX.Element;
export {};
