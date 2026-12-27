"use client";
import { useRef, useState } from "react";
/**
 * Two steps before a delete, a payment or an external send. A person
 * acknowledges the consequence, then confirms. Never call `setAcknowledged` for
 * them.
 */
export const useHitlConfirm = ({ onConfirm, requiresAcknowledgement = true, }) => {
    const [acknowledged, setAcknowledged] = useState(false);
    const [isPending, setPending] = useState(false);
    const [hasFailed, setFailed] = useState(false);
    const running = useRef(false);
    const isUnlocked = acknowledged || !requiresAcknowledgement;
    return {
        acknowledged,
        setAcknowledged,
        canConfirm: isUnlocked && !isPending,
        /** Runs the action once. Resolves to true when it went through. */
        confirm: async () => {
            if (!isUnlocked || running.current)
                return false;
            running.current = true;
            setPending(true);
            setFailed(false);
            try {
                await onConfirm();
                // The next action needs its own acknowledgement.
                setAcknowledged(false);
                return true;
            }
            catch {
                setFailed(true);
                return false;
            }
            finally {
                running.current = false;
                setPending(false);
            }
        },
        /** Forgets the acknowledgement and the last failure. */
        reset: () => {
            setAcknowledged(false);
            setFailed(false);
        },
        isPending,
        hasFailed,
    };
};
