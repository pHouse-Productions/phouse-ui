import { useEffect, useEffectEvent } from "react";
import { useLeaveQuestion, type AskToLeave } from "../hooks/useLeaveQuestion";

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
export const useDiscardGuard = ({
  visible,
  onClose,
  dirty = false,
  confirmDiscard,
}: Omit<DiscardGuardProps, "dirtyMessage"> & {
  visible: boolean;
  onClose: () => void;
}) => {
  const question = useLeaveQuestion(confirmDiscard);
  // Something else can close the panel, such as a save that just finished.
  const drop = useEffectEvent(() => question.answer(false));
  useEffect(() => {
    if (!visible) drop();
  }, [visible]);

  return {
    requestClose: () => {
      if (!dirty) return onClose();
      void question.ask().then((leave) => {
        if (leave) onClose();
      });
    },
    dialogProps: {
      visible: visible && question.isOpen,
      onLeave: () => question.answer(true),
      onStay: () => question.answer(false),
    },
  };
};
