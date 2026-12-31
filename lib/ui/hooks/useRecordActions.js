"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useLayoutEffect, useRef, useState } from "react";
import { DiscardDialog } from "../components/DiscardDialog.js";
import { placeRecordActions, } from "../components/recordActionModel.js";
import { useLeaveQuestion } from "./useLeaveQuestion.js";
/** Places a record's actions and runs them one at a time. */
export const useRecordActions = ({ actions, dirty = false, busy = false, dirtyMessage, confirmDiscard, onError, limits, }) => {
    const question = useLeaveQuestion(confirmDiscard);
    const [pendingId, setPendingId] = useState();
    // A ref, so a second press in the same frame sees it too.
    const isTaken = useRef(false);
    // The screen can change while the question or an action's promise is open.
    const latest = useRef({ actions, busy, onError });
    useLayoutEffect(() => {
        latest.current = { actions, busy, onError };
    });
    const start = async (action) => {
        const result = action.run();
        if (!result)
            return;
        setPendingId(action.id);
        await result;
    };
    const askThenStart = async (action) => {
        if (!(await question.ask()))
            return;
        const current = latest.current.actions.find(({ id }) => id === action.id);
        if (!current || current.unavailable || latest.current.busy)
            return;
        await start(current);
    };
    const run = async (action) => {
        if (isTaken.current || busy || action.unavailable)
            return;
        isTaken.current = true;
        try {
            await (dirty && !action.keepsEdits
                ? askThenStart(action)
                : start(action));
        }
        catch (error) {
            const report = latest.current.onError;
            if (!report)
                throw error;
            report(error);
        }
        finally {
            isTaken.current = false;
            setPendingId(undefined);
        }
    };
    return {
        ...placeRecordActions(actions, limits),
        run: (action) => void run(action),
        pendingId,
        discardDialog: (_jsx(DiscardDialog, { visible: question.isOpen, onLeave: () => question.answer(true), onStay: () => question.answer(false), description: dirtyMessage })),
    };
};
