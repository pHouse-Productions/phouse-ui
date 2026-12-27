"use client";
import { useEffect, useEffectEvent } from "react";
import { useLeaveQuestion } from "../hooks/useLeaveQuestion.js";
/** Puts a question between a panel's own ways out and its `onClose`. */
export const useDiscardGuard = ({ visible, onClose, dirty = false, confirmDiscard, }) => {
    const question = useLeaveQuestion(confirmDiscard);
    // Something else can close the panel, such as a save that just finished.
    const drop = useEffectEvent(() => question.answer(false));
    useEffect(() => {
        if (!visible)
            drop();
    }, [visible]);
    return {
        requestClose: () => {
            if (!dirty)
                return onClose();
            void question.ask().then((leave) => {
                if (leave)
                    onClose();
            });
        },
        dialogProps: {
            visible: visible && question.isOpen,
            onLeave: () => question.answer(true),
            onStay: () => question.answer(false),
        },
    };
};
