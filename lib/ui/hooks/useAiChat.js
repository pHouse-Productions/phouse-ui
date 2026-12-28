"use client";
import { useEffect, useId, useRef, useState } from "react";
import { canDecide, findAction, toOutcome, upsertMessage, } from "../components/aiChatModel.js";
import { describeError, useLatestState } from "./useLatestState.js";
/** Says how a message ended, rather than adding to it. */
const isEnded = ({ status }) => status === "stopped" || status === "partial" || status === "failed";
/** A conversation with an assistant that asks before it acts. */
export const useAiChat = ({ messages: controlled, defaultMessages = [], onMessagesChange, onSend, onApproveAction, onRejectAction, onEditAction, isStreaming: streamsOutside = false, draft: controlledDraft, onDraftChange, onStop, maxLength = Infinity, }) => {
    const idPrefix = useId();
    const sentCount = useRef(0);
    const own = useLatestState(controlled ?? defaultMessages);
    const actionStates = useLatestState({});
    const [ownDraft, setOwnDraft] = useState("");
    const draft = controlledDraft ?? ownDraft;
    const setDraft = (next) => {
        setOwnDraft(next);
        onDraftChange?.(next);
    };
    const [isSending, setSending] = useState(false);
    const [error, setError] = useState(null);
    const running = useRef(null);
    /** Replies of the running request, to mark when it is stopped. */
    const openReplies = useRef(new Set());
    const lastSent = useRef(null);
    const isStreaming = isSending || streamsOutside;
    const latest = useRef({ controlled, onMessagesChange });
    useEffect(() => {
        latest.current = { controlled, onMessagesChange };
    });
    const getMessages = () => latest.current.controlled ?? own.getLatest();
    const changeMessages = (next) => {
        if (latest.current.controlled) {
            // Several updates can arrive before the owner renders the first one.
            if (latest.current.onMessagesChange)
                latest.current.controlled = next;
        }
        else
            own.update(() => next);
        latest.current.onMessagesChange?.(next);
    };
    const update = (message) => changeMessages(upsertMessage(getMessages(), message));
    const request = async (message) => {
        const controller = new AbortController();
        running.current = controller;
        openReplies.current = new Set();
        const { signal } = controller;
        // A late answer must not undo a stop, but it may still say how far it got.
        const updateReply = (reply) => {
            if (signal.aborted && !isEnded(reply))
                return;
            openReplies.current.add(reply.id);
            update(reply);
        };
        lastSent.current = message;
        setSending(true);
        setError(null);
        try {
            const reply = await onSend({
                text: message.text,
                // An owner that adds messages itself may not have added this one yet.
                messages: upsertMessage(getMessages(), message),
                update: updateReply,
            }, { signal });
            if (reply)
                updateReply(reply);
            return !signal.aborted;
        }
        catch (reason) {
            if (signal.aborted)
                return false;
            setError(describeError(reason, "The assistant did not answer."));
            return false;
        }
        finally {
            if (running.current === controller) {
                running.current = null;
                setSending(false);
            }
        }
    };
    const isBusy = () => running.current !== null || streamsOutside;
    const stop = () => {
        if (!isBusy())
            return;
        const controller = running.current;
        if (controller) {
            running.current = null;
            setSending(false);
            controller.abort();
            for (const message of getMessages())
                if (openReplies.current.has(message.id) &&
                    (message.status ?? "streaming") === "streaming")
                    update({ ...message, status: "stopped" });
        }
        onStop?.();
    };
    const messages = controlled ?? own.value;
    const getActionState = (action) => {
        const { status = "pending", error, retryable, outcomeDetail } = action;
        const given = { status, error, retryable, outcomeDetail };
        const state = actionStates.getLatest()[action.id];
        if (!state)
            return given;
        const { ownerStatus, ...own } = state;
        // Your server may find out later what happened, and then it knows best.
        if (own.status === "unknown" && action.status && status !== ownerStatus)
            return given;
        return {
            // What the action said before this decision no longer applies.
            error: undefined,
            outcomeDetail: undefined,
            retryable: own.status === "failed" ? retryable : undefined,
            ...own,
        };
    };
    const setActionState = (id, state) => actionStates.update((current) => ({
        ...current,
        [id]: {
            ...state,
            ownerStatus: findAction(getMessages(), id)?.status,
        },
    }));
    const canRun = (action) => {
        const { status, retryable } = getActionState(action);
        return canDecide(status, retryable);
    };
    return {
        /** The conversation, with each action's current status filled in. */
        messages: messages.map((message) => message.actions
            ? {
                ...message,
                actions: message.actions.map((action) => ({
                    ...action,
                    ...getActionState(action),
                })),
            }
            : message),
        draft,
        setDraft,
        isStreaming,
        canSend: draft.trim() !== "" && draft.trim().length <= maxLength && !isStreaming,
        /** Stops the reply that is coming in, and marks it as stopped. */
        stop,
        error,
        /** Sends the draft, or the given text. Resolves to true when it worked. */
        send: async (given) => {
            const text = (given ?? draft).trim();
            if (text === "" || text.length > maxLength || isBusy())
                return false;
            if (given === undefined)
                setDraft("");
            sentCount.current += 1;
            const message = {
                id: `${idPrefix}-user-${sentCount.current}`,
                role: "user",
                text,
            };
            update(message);
            return request(message);
        },
        /** Sends the last message again without repeating it in the list. */
        retry: async () => {
            const message = lastSent.current;
            return message !== null && !isBusy() && request(message);
        },
        dismissError: () => setError(null),
        /**
         * Runs an action a person approved. A destructive one does nothing without
         * `acknowledged`, which must come from that person's own tap.
         */
        approveAction: async (id, { acknowledged = false } = {}) => {
            const action = findAction(getMessages(), id);
            if (!action || !canRun(action))
                return false;
            if (action.risk === "destructive" && !acknowledged)
                return false;
            setActionState(id, { status: "submitting" });
            try {
                const outcome = toOutcome(await onApproveAction?.(action));
                setActionState(id, outcome);
                return outcome.status === "approved";
            }
            catch (reason) {
                setActionState(id, {
                    status: "failed",
                    error: describeError(reason, "That did not go through. Try again."),
                });
                return false;
            }
        },
        rejectAction: async (id) => {
            const action = findAction(getMessages(), id);
            if (!action)
                return false;
            const before = getActionState(action);
            if (!canRun(action))
                return false;
            setActionState(id, { status: "submitting" });
            try {
                await onRejectAction?.(action);
                setActionState(id, { status: "rejected" });
                return true;
            }
            catch (reason) {
                setActionState(id, {
                    status: before.status,
                    error: describeError(reason, "That was not canceled. Try again."),
                });
                return false;
            }
        },
        editAction: (id) => {
            const action = findAction(getMessages(), id);
            if (action)
                onEditAction?.(action);
        },
    };
};
