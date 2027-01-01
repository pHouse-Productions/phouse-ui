"use client";
import { useEffect, useRef, useState } from "react";
import { getClearedNames } from "../components/fieldOrder.js";
import { applyFormMode, areValuesEqual, createDraft, getRows, isFieldVisible, resolveFields, validateDraft, } from "../components/recordFormModel.js";
import { useLatestState } from "./useLatestState.js";
const isSameDraft = (a, b) => Object.keys({ ...a, ...b }).every((name) => areValuesEqual(a[name], b[name]));
/** Leaves out defaults that have not arrived yet. */
const getDefined = (values = {}) => Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
const isInField = (path, name) => path === name || path.startsWith(`${name}.`);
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
export function useRecordForm({ schema, fields: givenFields, initialValues, defaultDraft, mode = "create", onSubmit, onInvalid, resetOnSubmit = false, formatError, extraDirty = false, }) {
    const fields = resolveFields(schema, givenFields);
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
    // Values a field held while nobody had set it, with its default at that time.
    const unowned = useRef(new Map());
    const rememberUnowned = (names, values) => {
        for (const name of names) {
            if (!owned.current || owned.current.has(name))
                continue;
            const others = (unowned.current.get(name) ?? []).filter((item) => !areValuesEqual(item.value, values[name]));
            const seed = seeded.current[name];
            unowned.current.set(name, [...others, { value: values[name], seed }]);
        }
    };
    const [saved, setSaved] = useState(draft);
    const [touched, setTouched] = useState(new Set());
    const [submitError, setSubmitError] = useState(null);
    const [isSubmitting, setSubmitting] = useState(false);
    const [resetCount, setResetCount] = useState(0);
    const running = useRef(false);
    // A reset starts over, so a save that was still running then no longer counts.
    const submitGeneration = useRef(0);
    useEffect(() => {
        const keep = owned.current;
        if (!keep)
            return;
        const late = fields.filter(({ name }) => defaults[name] !== undefined);
        const changes = Object.entries(createDraft(late, defaults)).filter(([name, value]) => !areValuesEqual(value, seeded.current[name]));
        if (changes.length === 0)
            return;
        const applied = Object.fromEntries(changes.filter(([name]) => !keep.has(name)));
        rememberUnowned(Object.keys(applied), latestDraft.getLatest());
        seeded.current = { ...seeded.current, ...Object.fromEntries(changes) };
        setSaved((current) => ({ ...current, ...applied }));
        latestDraft.update((current) => ({ ...current, ...applied }));
    });
    const result = validateDraft(schema, fields, draft);
    const allErrors = result.success ? {} : result.errors;
    const errors = Object.fromEntries(Object.entries(allErrors).filter(([name]) => touched.has(name)));
    const blurField = (...names) => setTouched((current) => new Set([...current, ...names]));
    const reset = () => {
        submitGeneration.current += 1;
        running.current = false;
        setSubmitting(false);
        const next = createStart();
        seeded.current = next;
        owned.current = new Set();
        unowned.current.clear();
        latestDraft.update(() => next);
        setSaved(next);
        setTouched(new Set());
        setSubmitError(null);
        setResetCount((count) => count + 1);
    };
    return {
        draft,
        setValue: (name, given, { release = false } = {}) => {
            const before = latestDraft.getLatest();
            const keep = owned.current;
            const origin = release && keep
                ? unowned.current
                    .get(name)
                    ?.find((item) => areValuesEqual(item.value, given))
                : undefined;
            const seed = seeded.current[name];
            const hasLateDefault = origin !== undefined && !areValuesEqual(origin.seed, seed);
            const value = hasLateDefault ? seed : given;
            const isUnowned = origin !== undefined ||
                (release && !keep?.has(name) && areValuesEqual(before[name], given));
            const dependents = areValuesEqual(before[name], value)
                ? []
                : getClearedNames(applyFormMode(fields, mode), name);
            const cleared = createDraft(fields.filter((field) => dependents.includes(field.name)));
            rememberUnowned([name, ...dependents], before);
            const next = { ...before, ...cleared, [name]: value };
            latestDraft.update(() => next);
            if (hasLateDefault)
                setSaved((current) => ({ ...current, [name]: value }));
            if (isUnowned)
                keep?.delete(name);
            else
                keep?.add(name);
            for (const dependent of dependents)
                keep?.delete(dependent);
            const isRows = fields.some((field) => field.name === name && field.kind === "rows");
            // A cleared or hidden field starts over, without its old message.
            const fresh = [
                ...dependents,
                ...fields
                    .filter((field) => !isFieldVisible(field, next))
                    .map((field) => field.name),
            ];
            setTouched((current) => {
                const moved = isRows
                    ? moveTouched(current, name, before[name], value)
                    : current;
                return new Set([...moved].filter((path) => !fresh.some((item) => isInField(path, item))));
            });
            setSubmitError(null);
        },
        blurField: (name) => blurField(name),
        errors,
        submitError,
        isValid: result.success,
        isDirty: Boolean(extraDirty) || !isSameDraft(draft, saved),
        isSubmitting,
        resetCount,
        mode,
        ...(defaultDraft && { seededValues: seeded.current }),
        handleSubmit: async ({ onInvalid: onInvalidHere = onInvalid, } = {}) => {
            if (running.current)
                return false;
            blurField(...fields
                .filter((field) => isFieldVisible(field, draft))
                .map(({ name }) => name), ...Object.keys(allErrors));
            if (!result.success) {
                const paths = Object.keys(result.errors);
                for (const { name } of fields) {
                    const path = paths.find((item) => isInField(item, name));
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
            const gen = submitGeneration.current;
            const isCurrent = () => submitGeneration.current === gen;
            running.current = true;
            setSubmitting(true);
            setSubmitError(null);
            try {
                await onSubmit(result.data);
                if (!isCurrent())
                    return false;
                if (resetOnSubmit)
                    reset();
                else {
                    setSaved(draft);
                    owned.current = null;
                }
                return true;
            }
            catch (err) {
                if (!isCurrent())
                    return false;
                const formatted = formatError?.(err)?.trim();
                setSubmitError(formatted || "Your changes were not saved. Try again.");
                return false;
            }
            finally {
                if (isCurrent()) {
                    running.current = false;
                    setSubmitting(false);
                }
            }
        },
        reset,
    };
}
