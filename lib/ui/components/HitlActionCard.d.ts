import { type SlotProps } from "../theme/slots.js";
import { type AiAction, type AiActionOutcome, type HitlActionDiff, type HitlResultLink } from "./aiChatModel.js";
export type { HitlActionDiff, HitlResultLink };
export type HitlActionCardProps = SlotProps<"HitlActionCard"> & {
    /** With a `status`, you own the state. Without one, the card keeps it. */
    action: AiAction;
    /**
     * A rejected promise marks the action as failed and allows a retry. Resolve to
     * an outcome for anything else, such as `{ status: "unknown" }`.
     */
    onApprove: (action: AiAction, approval: {
        acknowledged: boolean;
    }) => void | AiActionOutcome | Promise<void | AiActionOutcome>;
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
    /** Set false for a failure that a second try cannot fix. */
    retryable?: boolean;
    /** What happened, shown once the action is settled. */
    outcomeDetail?: string;
    /** Wording of the button that turns the action down. Defaults to "Cancel". */
    dismissLabel?: string;
    /**
     * Asks the assistant for a new proposal. Its button shows when the action
     * expired, met a conflict, has an unknown outcome or cannot be retried.
     */
    onAskAgain?: (action: AiAction) => void;
    askAgainLabel?: string;
};
/**
 * An action an assistant proposes, for a person to approve or cancel. A
 * destructive one stays locked until they tick its acknowledgement.
 */
export declare const HitlActionCard: ({ action, onApprove, onReject, collapseDetails, diffs: propDiffs, onEdit, editLabel, warnings: propWarnings, resultLink: propResultLink, retryable: propRetryable, outcomeDetail: propOutcomeDetail, dismissLabel, onAskAgain, askAgainLabel, styles: slotStyles, style, }: HitlActionCardProps) => import("react").JSX.Element;
