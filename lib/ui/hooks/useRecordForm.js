"use client";
import { useEffect, useRef, useState } from "react";
import { getDependentNames } from "../components/fieldOrder.js";
import { areValuesEqual, createDraft, getRows, validateDraft, } from "../components/recordFormModel.js";
import { useLatestState } from "./useLatestState.js";
const isSameDraft = (a, b) => Object.keys({ ...a, ...b }).every((name) => areValuesEqual(a[name], b[name]));
/** Leaves out defaults that have not arrived yet. */
const getDefined = (values = {}) => Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
/**
 * Keeps "someone left this field" with its row after rows move or go away. A row
 * that was only edited is a new object in the same place.
 */
const moveTouched = (touched, name, before, after) => {
    const [oldRows, newRows] = [getRows(before), getRows(after)];
    return new Set([...touched].flatMap((path) => {
        if (!path.startsWith(`${name}.`))
            return [path];
        const [index = "", ...inner] = path.slice(name.length + 1).split(".");
        const row = oldRows[Number(index)];
        const moved = row ? newRows.indexOf(row) : -1;
        if (moved >= 0)
            return [[name, moved, ...inner].join(".")];
        return oldRows.length === newRows.length ? [path] : [];
    }));
};
export function useRecordForm({ schema, fields, initialValues, defaultDraft, mode = "create", onSubmit, onInvalid, resetOnSubmit = false, }) {
    const defaults = mode === "edit" ? {} : getDefined(defaultDraft);
    const createStart = () => createDraft(fields, {
        ...initialValues,
        ...defaults,
    });
    const [start] = useState(createStart);
    const latestDraft = useLatestState(start);
    const draft = latestDraft.value;
    const seeded = useRef(start);
    // Fields that a person or AI has set. Null once saved, when no default fits.
    const owned = useRef(new Set());
    const [saved, setSaved] = useState(draft);
    const [touched, setTouched] = useState(new Set());
    const [submitError, setSubmitError] = useState(null);
    const [isSubmitting, setSubmitting] = useState(false);
    const [resetCount, setResetCount] = useState(0);
    const running = useRef(false);
    useEffect(() => {
        const keep = owned.current;
        if (!keep)
            return;
        const late = fields.filter(({ name }) => defaults[name] !== undefined);
        const changes = Object.entries(createDraft(late, defaults)).filter(([name, value]) => !areValuesEqual(value, seeded.current[name]));
        if (changes.length === 0)
            return;
        const values = Object.fromEntries(changes);
        seeded.current = { ...seeded.current, ...values };
        setSaved((current) => ({ ...current, ...values }));
        latestDraft.update((current) => ({
            ...current,
            ...Object.fromEntries(changes.filter(([name]) => !keep.has(name))),
        }));
    });
    const result = validateDraft(schema, fields, draft);
    const allErrors = result.success ? {} : result.errors;
    const errors = Object.fromEntries(Object.entries(allErrors).filter(([name]) => touched.has(name)));
    const blurField = (...names) => setTouched((current) => new Set([...current, ...names]));
    const reset = () => {
        const next = createStart();
        seeded.current = next;
        owned.current = new Set();
        latestDraft.update(() => next);
        setSaved(next);
        setTouched(new Set());
        setSubmitError(null);
        setResetCount((count) => count + 1);
    };
    return {
        draft,
        setValue: (name, value) => {
            const before = latestDraft.getLatest();
            const dependents = areValuesEqual(before[name], value)
                ? []
                : getDependentNames(fields, name);
            const cleared = createDraft(fields.filter((field) => dependents.includes(field.name)));
            latestDraft.update(() => ({ ...before, ...cleared, [name]: value }));
            owned.current?.add(name);
            for (const dependent of dependents)
                owned.current?.delete(dependent);
            const isRows = fields.some((field) => field.name === name && field.kind === "rows");
            if (isRows || dependents.length > 0)
                setTouched((current) => {
                    const kept = new Set(isRows ? moveTouched(current, name, before[name], value) : current);
                    // A cleared field starts over, without its old message.
                    return new Set([...kept].filter((path) => !dependents.some((item) => path === item || path.startsWith(`${item}.`))));
                });
            setSubmitError(null);
        },
        blurField: (name) => blurField(name),
        errors,
        submitError,
        isValid: result.success,
        isDirty: !isSameDraft(draft, saved),
        isSubmitting,
        resetCount,
        mode,
        ...(defaultDraft && { seededValues: seeded.current }),
        handleSubmit: async ({ onInvalid: onInvalidHere = onInvalid, } = {}) => {
            if (running.current)
                return false;
            blurField(...fields.map(({ name }) => name), ...Object.keys(allErrors));
            if (!result.success) {
                const paths = Object.keys(result.errors);
                for (const { name } of fields) {
                    const path = paths.find((item) => item === name || item.startsWith(`${name}.`));
                    if (path === undefined)
                        continue;
                    if (path === name)
                        onInvalidHere?.(name);
                    else
                        onInvalidHere?.(name, path);
                    break;
                }
                setSubmitError(result.formError);
                return false;
            }
            running.current = true;
            setSubmitting(true);
            setSubmitError(null);
            try {
                await onSubmit(result.data);
                if (resetOnSubmit)
                    reset();
                else {
                    setSaved(draft);
                    owned.current = null;
                }
                return true;
            }
            catch {
                setSubmitError("Your changes were not saved. Try again.");
                return false;
            }
            finally {
                running.current = false;
                setSubmitting(false);
            }
        },
        reset,
    };
}
