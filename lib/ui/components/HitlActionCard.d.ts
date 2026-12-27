import { type SlotProps } from "../theme/slots.js";
import { type AiAction, type HitlActionDiff, type HitlResultLink } from "./aiChatModel.js";
export type { HitlActionDiff, HitlResultLink };
export type HitlActionCardProps = SlotProps<"HitlActionCard"> & {
    /** With a `status`, you own the state. Without one, the card keeps it. */
    action: AiAction;
    /** A rejected promise marks the action as failed and allows a retry. */
    onApprove: (action: AiAction, approval: {
        acknowledged: boolean;
    }) => void | Promise<void>;
    onReject?: (action: AiAction) => void | Promise<void>;
    /**
     * Adds a button that opens and closes the payload. It starts open, and closes
     * by itself once someone has decided.
     */
    collapseDetails?: boolean;
    diffs?: readonly HitlActionDiff[];
    onEdit?: () => void;
    editLabel?: string;
    warnings?: readonly string[];
    resultLink?: HitlResultLink;
};
/**
 * An action an assistant proposes, for a person to approve or cancel. A
 * destructive one stays locked until they tick its acknowledgement.
 */
export declare const HitlActionCard: ({ action, onApprove, onReject, collapseDetails, diffs: propDiffs, onEdit, editLabel, warnings: propWarnings, resultLink: propResultLink, styles: slotStyles, style, }: HitlActionCardProps) => import("react").JSX.Element;
