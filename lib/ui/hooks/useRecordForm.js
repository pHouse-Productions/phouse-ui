"use client";
import { useRef, useState } from "react";
import { areValuesEqual, createDraft, validateDraft, } from "../components/recordFormModel.js";
const isSameDraft = (a, b) => Object.keys({ ...a, ...b }).every((name) => areValuesEqual(a[name], b[name]));
/**
 * Draft state and checks for a form with a Zod schema. Numbers stay text while
 * someone types, custom fields hold arbitrary values, and `onSubmit` gets parsed values.
 */
export const useRecordForm = ({ schema, fields, initialValues, onSubmit, onInvalid, resetOnSubmit = false, }) => {
    const [draft, setDraft] = useState(() => createDraft(fields, initialValues));
    const [saved, setSaved] = useState(draft);
    const [touched, setTouched] = useState(new Set());
    const [submitError, setSubmitError] = useState(null);
    const [isSubmitting, setSubmitting] = useState(false);
    const running = useRef(false);
    const result = validateDraft(schema, fields, draft);
    const allErrors = result.success ? {} : result.errors;
    const errors = Object.fromEntries(Object.entries(allErrors).filter(([name]) => touched.has(name)));
    const blurField = (...names) => setTouched((current) => new Set([...current, ...names]));
    const reset = () => {
        const next = createDraft(fields, initialValues);
        setDraft(next);
        setSaved(next);
        setTouched(new Set());
        setSubmitError(null);
    };
    return {
        /** What each control holds. */
        draft,
        setValue: (name, value) => {
            setDraft((current) => ({ ...current, [name]: value }));
            setSubmitError(null);
        },
        /** Shows the field's error from now on. Call it when the field loses focus. */
        blurField: (name) => blurField(name),
        /** Messages by field, for fields someone left or tried to submit. */
        errors,
        /** A problem with the whole form or with saving it. */
        submitError,
        isValid: result.success,
        /** The draft differs from the initial or last submitted values. */
        isDirty: !isSameDraft(draft, saved),
        isSubmitting,
        /** Checks, then submits once. Resolves to true when it was saved. */
        handleSubmit: async ({ onInvalid: onInvalidHere = onInvalid, } = {}) => {
            if (running.current)
                return false;
            blurField(...fields.map(({ name }) => name));
            if (!result.success) {
                const first = fields.find(({ name }) => result.errors[name]);
                if (first)
                    onInvalidHere?.(first.name);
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
                else
                    setSaved(draft);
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
        /** Goes back to the current `initialValues`. */
        reset,
    };
};
