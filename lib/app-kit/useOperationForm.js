"use client";
import { useRecordForm, } from "../ui/index.js";
import { useMutation, useQueryClient, } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { describeError, getServerFormErrors, } from "./queryErrors.js";
import { useUnsavedChangesGuard, } from "./useUnsavedChangesGuard.js";
const noErrors = { fields: {} };
/**
 * A form that saves with a mutation. It waits for files, shows the server's
 * messages on their fields, and knows what is unsaved.
 */
export const useOperationForm = ({ schema, fields, initialValues, defaultDraft, mode, mutationFn, onSuccess, invalidateKeys = [], resetOnSuccess = true, isExtraDirty = false, mapServerErrors = getServerFormErrors, guard: guardOptions = false, busyMessage = "Wait until your files are ready.", }) => {
    const queryClient = useQueryClient();
    const mutation = useMutation({ mutationFn });
    const [serverErrors, setServerErrors] = useState(noErrors);
    const saved = useRef(null);
    // The ref counts at once, for a submit in the same moment.
    const busyNow = useRef(new Set());
    const [isBusy, setBusy] = useState(false);
    const reportBusy = (name, busy) => {
        if (busy)
            busyNow.current.add(name);
        else
            busyNow.current.delete(name);
        setBusy(busyNow.current.size > 0);
    };
    const isFieldName = (name) => fields.some((field) => field.name === name);
    const readServerErrors = (error) => {
        const mapped = mapServerErrors(error);
        if (!mapped)
            return {
                fields: {},
                form: describeError(error, "Your changes were not saved. Try again."),
            };
        // A message about something the form does not show still has to show.
        const [stray] = Object.entries(mapped.fields)
            .filter(([name]) => !isFieldName(name))
            .map(([, message]) => message);
        return {
            fields: mapped.fields,
            form: mapped.form ?? stray ?? "Check the marked fields.",
        };
    };
    // Fields are locked while saving, so the first refused one gets focus after.
    const goToField = useRef(undefined);
    const refused = useRef(undefined);
    const form = useRecordForm({
        schema,
        fields,
        initialValues,
        defaultDraft,
        mode,
        resetOnSubmit: resetOnSuccess,
        onSubmit: async (values) => {
            setServerErrors(noErrors);
            try {
                saved.current = { result: await mutation.mutateAsync(values), values };
            }
            catch (error) {
                const found = readServerErrors(error);
                setServerErrors(found);
                refused.current = fields.find(({ name }) => found.fields[name])?.name;
                throw error;
            }
        },
    });
    useEffect(() => {
        if (form.isSubmitting || refused.current === undefined)
            return;
        goToField.current?.(refused.current);
        refused.current = undefined;
    }, [form.isSubmitting]);
    const isDirty = form.isDirty || isExtraDirty;
    const guard = useUnsavedChangesGuard(guardOptions !== false && isDirty, typeof guardOptions === "object" ? guardOptions : undefined);
    const handleSubmit = async (options) => {
        if (busyNow.current.size > 0)
            return false;
        goToField.current = options?.onInvalid;
        if (!(await form.handleSubmit(options)))
            return false;
        for (const queryKey of invalidateKeys)
            void queryClient.invalidateQueries({ queryKey });
        // The screen may leave before React has seen that nothing is unsaved.
        guard.allowLeave();
        if (saved.current)
            onSuccess?.(saved.current.result, saved.current.values);
        return true;
    };
    const state = {
        ...form,
        setValue: (name, value, options) => {
            form.setValue(name, value, options);
            // Also what the server said about its rows, such as "lines.0.amount".
            setServerErrors((current) => ({
                fields: Object.fromEntries(Object.entries(current.fields).filter(([key]) => key !== name && !key.startsWith(`${name}.`))),
            }));
        },
        errors: { ...form.errors, ...serverErrors.fields },
        submitError: form.submitError && (serverErrors.form ?? form.submitError),
        handleSubmit,
        reset: () => {
            form.reset();
            setServerErrors(noErrors);
            mutation.reset();
        },
    };
    return {
        /** Everything from `useRecordForm`, with the server's messages mixed in. */
        form: state,
        /** Spread on a `RecordForm`. For your own markup, use `form`. */
        formProps: {
            schema,
            fields,
            form: state,
            waitingFor: isBusy ? busyMessage : undefined,
        },
        /** Pass to a `FileField`. Saving waits while it is true. */
        onBusy: (busy) => reportBusy("files", busy),
        /** The same, for a form with several `FileField`s. */
        getBusyProps: (name) => ({
            onBusy: (busy) => reportBusy(name, busy),
        }),
        /** Files upload or get read. */
        isBusy,
        /** Pass to a `Drawer` or `Dialog` as `dirty`. */
        isDirty,
        canSubmit: !isBusy && !form.isSubmitting,
        /** Resolves to true when it was saved. */
        submit: () => handleSubmit(),
        reset: state.reset,
        /** Render `guard.dialog` when you turn `guard` on. */
        guard,
        /** The TanStack mutation, for anything not covered here. */
        mutation,
    };
};
