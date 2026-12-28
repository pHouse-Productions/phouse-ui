import { type ReactNode } from "react";
import type { AiFormFill } from "../hooks/useAiFormFill.js";
import { type SlotProps } from "../theme/slots.js";
import type { AiAttachment } from "./aiFillModel.js";
/** What the bar needs, whatever field names the form has. */
type FillState = Pick<AiFormFill, "prompt" | "setPrompt" | "attachments" | "addAttachment" | "removeAttachment" | "canFill" | "isFilling" | "error" | "foundNothing" | "fill" | "retry" | "pendingCount" | "acceptAll" | "discardAll"> & Partial<Pick<AiFormFill, "notices" | "dismissNotice" | "canUndoApply" | "lastAppliedCount" | "undoApply" | "clearUndo" | "turnCount" | "isFollowUp" | "cancel" | "ambiguous" | "pickCandidate" | "dismissAmbiguous">>;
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
    /** A control on each attachment, such as a "Save to Documents" checkbox. */
    renderAttachmentAction?: (attachment: AiAttachment) => ReactNode;
    /**
     * Shows only a button until someone opens it. Notices, choices and suggestions
     * stay visible while it is closed.
     */
    collapsible?: boolean;
    /** Controls whether it is open. Pair it with `onExpandedChange`. */
    expanded?: boolean;
    defaultExpanded?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
    /**
     * With a real keyboard, Enter sends and Shift+Enter adds a line. On by default
     * when `collapsible` is set.
     */
    submitOnEnter?: boolean;
    /** Stops new requests, for example while the form saves. */
    disabled?: boolean;
};
export type AiFillBarProps = SlotProps<"AiFillBar"> & AiFillBarOptions & {
    /** State from `useAiFormFill`. */
    fill: FillState;
};
/** Turns pasted text into suggested field values. */
export declare const AiFillBar: ({ fill, label, placeholder, followUpPlaceholder, submitLabel, followUpSubmitLabel, composerExtras, samples, onPickAttachment, renderAttachmentAction, collapsible, expanded: givenExpanded, defaultExpanded, onExpandedChange, submitOnEnter, disabled, styles: slotStyles, style, }: AiFillBarProps) => import("react").JSX.Element;
export {};
