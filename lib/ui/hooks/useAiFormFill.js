"use client";
import { useEffect, useId, useRef, useState } from "react";
import { getProposals, isBlankValue, } from "../components/aiFillModel.js";
import { areValuesEqual, } from "../components/recordFormModel.js";
import { describeError, useLatestState } from "./useLatestState.js";
/**
 * Suggested values for a form. Supports iterative follow-up turns that update
 * blank, default or AI-filled keys while preserving user-edited keys, built-in
 * apply-then-undo snapshots, and structured notices.
 */
export const useAiFormFill = ({ fields, values, onChange, onAiFill, mode = "review", userEditedKeys: controlledUserEdited, defaultValues, }) => {
    const idPrefix = useId();
    const [prompt, setPrompt] = useState("");
    const [attachments, setAttachments] = useState([]);
    const [isFilling, setFilling] = useState(false);
    const [error, setError] = useState(null);
    const [foundNothing, setFoundNothing] = useState(false);
    const proposals = useLatestState({});
    const internalUserEdited = useLatestState(new Set());
    const aiFilledKeys = useLatestState(new Set());
    const turns = useLatestState([]);
    const snapshots = useLatestState([]);
    const notices = useLatestState([]);
    const running = useRef(false);
    const lastInput = useRef(null);
    const baselineRef = useRef(defaultValues ?? { ...values });
    const lastObservedRef = useRef({
        ...values,
    });
    const pendingWritesRef = useRef(new Map());
    // Someone can keep typing while the request runs.
    const latest = useRef({
        fields,
        values,
        onChange,
        onAiFill,
        mode,
        controlledUserEdited,
        defaultValues,
    });
    useEffect(() => {
        latest.current = {
            fields,
            values,
            onChange,
            onAiFill,
            mode,
            controlledUserEdited,
            defaultValues,
        };
    });
    useEffect(() => {
        const baseline = defaultValues ?? baselineRef.current;
        const prev = lastObservedRef.current;
        const added = [];
        for (const field of fields) {
            const name = field.name;
            const nextValue = values[name];
            if (pendingWritesRef.current.has(name)) {
                if (areValuesEqual(nextValue, pendingWritesRef.current.get(name))) {
                    pendingWritesRef.current.delete(name);
                    continue;
                }
                pendingWritesRef.current.delete(name);
            }
            if (!areValuesEqual(nextValue, prev[name]) &&
                !isBlankValue(nextValue) &&
                !areValuesEqual(nextValue, baseline[name])) {
                added.push(name);
            }
        }
        if (added.length > 0) {
            internalUserEdited.update((current) => new Set([...current, ...added]));
            aiFilledKeys.update((current) => {
                const next = new Set(current);
                for (const name of added)
                    next.delete(name);
                return next;
            });
        }
        lastObservedRef.current = { ...values };
    }, [values, fields, defaultValues]);
    const getProtectedKeys = () => {
        const keys = new Set(internalUserEdited.getLatest());
        const external = latest.current.controlledUserEdited;
        if (external)
            for (const key of external)
                keys.add(key);
        return keys;
    };
    const writeField = (name, value) => {
        pendingWritesRef.current.set(name, value);
        latest.current.onChange(name, value);
    };
    const names = () => fields
        .map(({ name }) => name)
        .filter((name) => proposals.getLatest()[name] !== undefined);
    const settle = (name) => proposals.update(({ [name]: _settled, ...rest }) => rest);
    const pruneSnapshotField = (name) => {
        snapshots.update((stack) => {
            const top = stack.at(-1);
            if (!top || !top.appliedFields.includes(name))
                return stack;
            const remaining = top.appliedFields.filter((key) => key !== name);
            if (remaining.length === 0)
                return stack.slice(0, -1);
            return [...stack.slice(0, -1), { ...top, appliedFields: remaining }];
        });
    };
    const markUserEdited = (name) => {
        internalUserEdited.update((current) => new Set([...current, name]));
        aiFilledKeys.update((current) => {
            if (!current.has(name))
                return current;
            const next = new Set(current);
            next.delete(name);
            return next;
        });
        pruneSnapshotField(name);
    };
    const unmarkUserEdited = (name) => {
        internalUserEdited.update((current) => {
            if (!current.has(name))
                return current;
            const next = new Set(current);
            next.delete(name);
            return next;
        });
    };
    const undoField = (name) => {
        const proposal = proposals.getLatest()[name];
        if (!proposal)
            return;
        settle(name);
        aiFilledKeys.update((current) => {
            if (!current.has(name))
                return current;
            const next = new Set(current);
            next.delete(name);
            return next;
        });
        pruneSnapshotField(name);
        writeField(name, proposal.previousValue);
    };
    const undoApply = () => {
        const stack = snapshots.getLatest();
        const top = stack.at(-1);
        if (!top)
            return false;
        const protectedKeys = getProtectedKeys();
        snapshots.update((current) => current.slice(0, -1));
        for (const name of top.appliedFields) {
            if (protectedKeys.has(name))
                continue;
            settle(name);
            writeField(name, top.previousValues[name]);
        }
        aiFilledKeys.update(() => new Set(top.previousAiFilledKeys.filter((name) => !protectedKeys.has(name))));
        return true;
    };
    const run = async (input, options = { clearPrompt: false }) => {
        const callback = latest.current.onAiFill;
        if (!callback || running.current)
            return false;
        running.current = true;
        lastInput.current = input;
        setFilling(true);
        setError(null);
        setFoundNothing(false);
        try {
            const result = await callback(input);
            const { fields: nowFields, values: nowValues, mode: nowMode, defaultValues: nowDefaults, } = latest.current;
            const baseline = nowDefaults ?? baselineRef.current;
            const priorTurns = turns.getLatest();
            const priorAiFilled = aiFilledKeys.getLatest();
            const protectedKeys = getProtectedKeys();
            const skipKeys = new Set(protectedKeys);
            if (priorTurns.length > 0) {
                for (const field of nowFields) {
                    const val = nowValues[field.name];
                    if (!isBlankValue(val) &&
                        !priorAiFilled.has(field.name) &&
                        !areValuesEqual(val, baseline[field.name])) {
                        skipKeys.add(field.name);
                    }
                }
            }
            const next = getProposals(nowFields, nowValues, result, { skipKeys });
            const earlier = proposals.getLatest();
            const appliedFields = [];
            const previousValues = {};
            for (const { name } of nowFields) {
                const proposal = next[name];
                if (!proposal)
                    continue;
                // Undo goes back to the person's value, not to an older suggestion.
                const previousValue = earlier[name]?.previousValue !== undefined
                    ? earlier[name].previousValue
                    : proposal.previousValue;
                previousValues[name] = nowValues[name];
                appliedFields.push(name);
                writeField(name, proposal.value);
                if (nowMode === "review") {
                    // Back at the person's own value, so there is nothing left to review.
                    if (areValuesEqual(proposal.value, previousValue)) {
                        settle(name);
                    }
                    else {
                        proposals.update((current) => ({
                            ...current,
                            [name]: { ...proposal, previousValue },
                        }));
                    }
                }
            }
            if (appliedFields.length > 0) {
                snapshots.update((current) => [
                    ...current,
                    {
                        previousValues,
                        appliedFields,
                        previousAiFilledKeys: [...priorAiFilled],
                    },
                ]);
                aiFilledKeys.update((current) => new Set([...current, ...appliedFields]));
            }
            const turnNumber = priorTurns.length + 1;
            const nextNotices = (result.notices ?? []).map((notice, index) => ({
                ...notice,
                id: notice.id ?? `${idPrefix}-notice-${turnNumber}-${index}`,
            }));
            notices.update(() => nextNotices);
            const hasOutcome = appliedFields.length > 0 || nextNotices.length > 0;
            if (hasOutcome) {
                turns.update((current) => [
                    ...current,
                    {
                        prompt: input.prompt,
                        ...(input.attachments && { attachments: input.attachments }),
                        appliedFields,
                        ...(nextNotices.length > 0 && { notices: nextNotices }),
                    },
                ]);
                if (options.clearPrompt)
                    setPrompt("");
                setAttachments([]);
            }
            setFoundNothing(!hasOutcome);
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
    const protectedView = new Set(internalUserEdited.value);
    if (controlledUserEdited)
        for (const key of controlledUserEdited)
            protectedView.add(key);
    const topSnapshot = snapshots.value.at(-1);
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
        /** The last request worked but had nothing new to suggest or report. */
        foundNothing,
        /** Asks for suggestions or follow-up updates. Resolves to true when it worked. */
        fill: async (givenPrompt) => {
            if (isFilling)
                return false;
            const text = (givenPrompt ?? prompt).trim();
            if (text === "" && attachments.length === 0)
                return false;
            const priorTurns = turns.getLatest();
            const protectedKeys = getProtectedKeys();
            const input = {
                prompt: text,
                ...(attachments.length > 0 && { attachments: [...attachments] }),
                ...(priorTurns.length > 0 && {
                    turn: priorTurns.length + 1,
                    history: [...priorTurns],
                    currentValues: { ...latest.current.values },
                }),
                ...((priorTurns.length > 0 || protectedKeys.size > 0) && {
                    userEditedKeys: [...protectedKeys],
                }),
            };
            return run(input, { clearPrompt: givenPrompt === undefined });
        },
        /** Sends the last request again. */
        retry: async () => lastInput.current !== null && run(lastInput.current),
        /** Suggestions nobody has settled yet, by field. */
        proposals: proposals.value,
        pendingCount: Object.keys(proposals.value).length,
        /** Keeps the value. Call it too when a person accepts a suggestion. */
        acceptField: settle,
        /** Brings back the value from before the suggestion. */
        undoField,
        acceptAll: () => names().forEach(settle),
        discardAll: () => names().forEach(undoField),
        /** Completed turns in this session. */
        turns: turns.value,
        turnCount: turns.value.length,
        isFollowUp: turns.value.length > 0,
        /** Keys currently protected from follow-up overwrites and undo. */
        userEditedKeys: protectedView,
        markUserEdited,
        unmarkUserEdited,
        /** Keys filled by AI that may be refined on follow-up turns. */
        aiFilledKeys: aiFilledKeys.value,
        /** Structured warnings, unmatched items and ambiguities from the last fill. */
        notices: notices.value,
        dismissNotice: (id) => notices.update((current) => current.filter((item) => item.id !== id)),
        clearNotices: () => notices.update(() => []),
        /** True when the most recent applied turn can be reverted. */
        canUndoApply: topSnapshot !== undefined,
        lastAppliedCount: topSnapshot?.appliedFields.length ?? 0,
        undoApply,
        clearUndo: () => snapshots.update(() => []),
        /** Clears history, notices, snapshots, proposals and tracked edits. */
        reset: () => {
            setPrompt("");
            setAttachments([]);
            setError(null);
            setFoundNothing(false);
            proposals.update(() => ({}));
            turns.update(() => []);
            snapshots.update(() => []);
            notices.update(() => []);
            internalUserEdited.update(() => new Set());
            aiFilledKeys.update(() => new Set());
            pendingWritesRef.current.clear();
            baselineRef.current = latest.current.defaultValues ?? {
                ...latest.current.values,
            };
            lastObservedRef.current = { ...latest.current.values };
        },
    };
};
