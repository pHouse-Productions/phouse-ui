"use client";
import { useEffect, useId, useRef, useState } from "react";
import { canDecide, findAction, upsertMessage, } from "../components/aiChatModel.js";
import { describeError, useLatestState } from "./useLatestState.js";
/** A conversation with an assistant that asks before it acts. */
export const useAiChat = ({ messages: controlled, defaultMessages = [], onMessagesChange, onSend, onApproveAction, onRejectAction, onEditAction, isStreaming: streamsOutside = false, }) => {
    const idPrefix = useId();
    const sentCount = useRef(0);
    const own = useLatestState(controlled ?? defaultMessages);
    const actionStates = useLatestState({});
    const [draft, setDraft] = useState("");
    const [isSending, setSending] = useState(false);
    const [error, setError] = useState(null);
    const running = useRef(false);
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
        running.current = true;
        lastSent.current = message;
        setSending(true);
        setError(null);
        try {
            const reply = await onSend({
                text: message.text,
                // An owner that adds messages itself may not have added this one yet.
                messages: upsertMessage(getMessages(), message),
                update,
            });
            if (reply)
                update(reply);
            return true;
        }
        catch (reason) {
            setError(describeError(reason, "The assistant did not answer."));
            return false;
        }
        finally {
            running.current = false;
            setSending(false);
        }
    };
    const isBusy = () => running.current || streamsOutside;
    const messages = controlled ?? own.value;
    const getActionState = (action) => actionStates.getLatest()[action.id] ?? {
        status: action.status ?? "pending",
        error: action.error,
    };
    const setActionState = (id, state) => actionStates.update((current) => ({ ...current, [id]: state }));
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
        canSend: draft.trim() !== "" && !isStreaming,
        error,
        /** Sends the draft, or the given text. Resolves to true when it worked. */
        send: async (given) => {
            const text = (given ?? draft).trim();
            if (text === "" || isBusy())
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
            if (!action || !canDecide(getActionState(action).status))
                return false;
            if (action.risk === "destructive" && !acknowledged)
                return false;
            setActionState(id, { status: "submitting" });
            try {
                await onApproveAction?.(action);
                setActionState(id, { status: "approved" });
                return true;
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
            if (!canDecide(before.status))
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
