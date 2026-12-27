export type UseHitlConfirmOptions = {
    /** A rejected promise sets `hasFailed` and keeps the acknowledgement. */
    onConfirm: () => void | Promise<void>;
    /** Set false for a decision that needs one step. Defaults to true. */
    requiresAcknowledgement?: boolean;
};
/**
 * Two steps before a delete, a payment or an external send. A person
 * acknowledges the consequence, then confirms. Never call `setAcknowledged` for
 * them.
 */
export declare const useHitlConfirm: ({ onConfirm, requiresAcknowledgement, }: UseHitlConfirmOptions) => {
    acknowledged: boolean;
    setAcknowledged: import("react").Dispatch<import("react").SetStateAction<boolean>>;
    canConfirm: boolean;
    /** Runs the action once. Resolves to true when it went through. */
    confirm: () => Promise<boolean>;
    /** Forgets the acknowledgement and the last failure. */
    reset: () => void;
    isPending: boolean;
    hasFailed: boolean;
    /** What the last failed `onConfirm` threw. */
    error: unknown;
};
