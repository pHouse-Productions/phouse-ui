import { type AskToLeave } from "../hooks/useLeaveQuestion.js";
export type DiscardGuardProps = {
    /**
     * Asks before the backdrop, Escape, a swipe or the close button throws work
     * away. Your own buttons call `onClose` themselves, so they never ask.
     */
    dirty?: boolean;
    /** Says what would be lost. */
    dirtyMessage?: string;
    /** Asks in your own way. Resolve to true to close. */
    confirmDiscard?: AskToLeave;
};
/** Puts a question between a panel's own ways out and its `onClose`. */
export declare const useDiscardGuard: ({ visible, onClose, dirty, confirmDiscard, }: Omit<DiscardGuardProps, "dirtyMessage"> & {
    visible: boolean;
    onClose: () => void;
}) => {
    requestClose: () => void;
    dialogProps: {
        visible: boolean;
        onLeave: () => void;
        onStay: () => void;
    };
};
