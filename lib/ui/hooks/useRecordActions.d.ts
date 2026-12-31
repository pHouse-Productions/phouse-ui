import { type ReactNode } from "react";
import { type PlacedRecordActions, type RecordAction, type RecordActionLimits } from "../components/recordActionModel.js";
import { type AskToLeave } from "./useLeaveQuestion.js";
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
export declare const useRecordActions: ({ actions, dirty, busy, dirtyMessage, confirmDiscard, onError, limits, }: UseRecordActionsOptions) => RecordActions;
