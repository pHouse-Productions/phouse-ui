"use client";
import { useEffect, useRef, useState } from "react";
import { getProposals, } from "../components/aiFillModel.js";
import { describeError, useLatestState } from "./useLatestState.js";
/**
 * Suggested values for a form. They show in the fields right away, marked as
 * suggestions, until a person accepts or undoes each one.
 */
export const useAiFormFill = ({ fields, values, onChange, onAiFill, }) => {
    const [prompt, setPrompt] = useState("");
    const [attachments, setAttachments] = useState([]);
    const [isFilling, setFilling] = useState(false);
    const [error, setError] = useState(null);
    const [foundNothing, setFoundNothing] = useState(false);
    const proposals = useLatestState({});
    const running = useRef(false);
    const lastInput = useRef(null);
    // Someone can keep typing while the request runs.
    const latest = useRef({ fields, values });
    useEffect(() => {
        latest.current = { fields, values };
    });
    const names = () => fields
        .map(({ name }) => name)
        .filter((name) => proposals.getLatest()[name] !== undefined);
    const settle = (name) => proposals.update(({ [name]: _settled, ...rest }) => rest);
    const undoField = (name) => {
        const proposal = proposals.getLatest()[name];
        if (!proposal)
            return;
        settle(name);
        onChange(name, proposal.previousValue);
    };
    const run = async (input) => {
        if (!onAiFill || running.current)
            return false;
        running.current = true;
        lastInput.current = input;
        setFilling(true);
        setError(null);
        setFoundNothing(false);
        try {
            const result = await onAiFill(input);
            const { fields: nowFields, values: nowValues } = latest.current;
            const next = getProposals(nowFields, nowValues, result);
            const earlier = proposals.getLatest();
            for (const { name } of nowFields) {
                const proposal = next[name];
                if (!proposal)
                    continue;
                // Undo goes back to the person's value, not to an older suggestion.
                const previousValue = earlier[name]?.previousValue ?? proposal.previousValue;
                onChange(name, proposal.value);
                // Back at the person's own value, so there is nothing left to review.
                if (proposal.value === previousValue) {
                    settle(name);
                    continue;
                }
                proposals.update((current) => ({
                    ...current,
                    [name]: { ...proposal, previousValue },
                }));
            }
            setFoundNothing(Object.keys(next).length === 0);
            return true;
        }
        catch (reason) {
            setError(describeError(reason, "The fields were not filled. Try again."));
            return false;
        }
        finally {
            running.current = false;
            setFilling(false);
        }
    };
    const canFill = !isFilling && (prompt.trim() !== "" || attachments.length > 0);
    return {
        prompt,
        setPrompt,
        attachments,
        addAttachment: (attachment) => setAttachments((current) => [
            ...current.filter(({ id }) => id !== attachment.id),
            attachment,
        ]),
        removeAttachment: (id) => setAttachments((current) => current.filter((item) => item.id !== id)),
        canFill,
        isFilling,
        error,
        /** The last request worked but had nothing new to suggest. */
        foundNothing,
        /** Asks for suggestions. Resolves to true when the request worked. */
        fill: async () => canFill &&
            run({
                prompt: prompt.trim(),
                ...(attachments.length > 0 && { attachments: [...attachments] }),
            }),
        /** Sends the last request again. */
        retry: async () => lastInput.current !== null && run(lastInput.current),
        /** Suggestions nobody has settled yet, by field. */
        proposals: proposals.value,
        pendingCount: Object.keys(proposals.value).length,
        /** Keeps the value. Call it too when a person edits the field. */
        acceptField: settle,
        /** Brings back the value from before the suggestion. */
        undoField,
        acceptAll: () => names().forEach(settle),
        discardAll: () => names().forEach(undoField),
    };
};
