import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DiscardDialog } from "../components/DiscardDialog";
import {
  placeRecordActions,
  type PlacedRecordActions,
  type RecordAction,
  type RecordActionLimits,
} from "../components/recordActionModel";
import { useLeaveQuestion, type AskToLeave } from "./useLeaveQuestion";

export type UseRecordActionsOptions = {
  actions: readonly RecordAction[];
  /** Asks before an action runs, unless the action has `keepsEdits`. */
  dirty?: boolean;
  /** Something else is running, such as a save. No action runs meanwhile. */
  busy?: boolean;
  /** Says what would be lost. */
  dirtyMessage?: string;
  /** Asks in your own way. Resolve to true to run the action. */
  confirmDiscard?: AskToLeave;
  /** Gets what an action threw or rejected with. Without it, the error stays uncaught. */
  onError?: (error: unknown) => void;
  /** How many buttons fit. Defaults to 2 in the footer and 2 in the bar. */
  limits?: RecordActionLimits;
};

export type RecordActions = PlacedRecordActions & {
  /** Asks about unsaved edits when needed, then runs the action. */
  run: (action: RecordAction) => void;
  /** The action whose promise is still open. */
  pendingId?: string;
  /** The built-in question. Render it once, anywhere. */
  discardDialog: ReactNode;
};

/** Places a record's actions and runs them one at a time. */
export const useRecordActions = ({
  actions,
  dirty = false,
  busy = false,
  dirtyMessage,
  confirmDiscard,
  onError,
  limits,
}: UseRecordActionsOptions): RecordActions => {
  const question = useLeaveQuestion(confirmDiscard);
  const [pendingId, setPendingId] = useState<string>();
  // A ref, so a second press in the same frame sees it too.
  const isTaken = useRef(false);
  // The screen can change while the question or an action's promise is open.
  const latest = useRef({ actions, busy, onError });
  useLayoutEffect(() => {
    latest.current = { actions, busy, onError };
  });

  const start = async (action: RecordAction) => {
    const result = action.run();
    if (!result) return;
    setPendingId(action.id);
    await result;
  };
  const askThenStart = async (action: RecordAction) => {
    if (!(await question.ask())) return;
    const current = latest.current.actions.find(({ id }) => id === action.id);
    if (!current || current.unavailable || latest.current.busy) return;
    await start(current);
  };
  const run = async (action: RecordAction) => {
    if (isTaken.current || busy || action.unavailable) return;
    isTaken.current = true;
    try {
      await (dirty && !action.keepsEdits
        ? askThenStart(action)
        : start(action));
    } catch (error) {
      const report = latest.current.onError;
      if (!report) throw error;
      report(error);
    } finally {
      isTaken.current = false;
      setPendingId(undefined);
    }
  };

  return {
    ...placeRecordActions(actions, limits),
    run: (action) => void run(action),
    pendingId,
    discardDialog: (
      <DiscardDialog
        visible={question.isOpen}
        onLeave={() => question.answer(true)}
        onStay={() => question.answer(false)}
        description={dirtyMessage}
      />
    ),
  };
};
