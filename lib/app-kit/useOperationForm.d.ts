import { type RecordFormInput, type RecordFormOutput, type RecordFormSchema, type RecordFormState, type UseRecordFormOptions } from "../ui/index.js";
import { type QueryKey } from "@tanstack/react-query";
import { type ServerFormErrors } from "./queryErrors.js";
import { type UnsavedChangesGuardOptions } from "./useUnsavedChangesGuard.js";
export type UseOperationFormOptions<Schema extends RecordFormSchema, Result> = Pick<UseRecordFormOptions<Schema>, "schema" | "fields" | "initialValues" | "defaultDraft" | "mode"> & {
    /** Your server call. It gets parsed, typed values. */
    mutationFn: (values: RecordFormOutput<Schema>) => Promise<Result>;
    /** Runs after a save, when leaving no longer asks. Close or navigate here. */
    onSuccess?: (result: Result, values: RecordFormOutput<Schema>) => void;
    /** Lists to load again after a save. */
    invalidateKeys?: readonly QueryKey[];
    /**
     * Goes back to `initialValues` after a save. Defaults to true, for a form that
     * adds things. Set false to keep the saved values, for one that edits them.
     */
    resetOnSuccess?: boolean;
    /** Something outside `fields` changed too, such as picked files. */
    isExtraDirty?: boolean;
    /**
     * Finds messages for single fields in a server error. Defaults to
     * `getServerFormErrors`.
     */
    mapServerErrors?: (error: unknown) => ServerFormErrors | null;
    /** Asks before someone leaves with unsaved changes. Render `guard.dialog`. */
    guard?: boolean | UnsavedChangesGuardOptions;
    /** Said while files upload or get read. */
    busyMessage?: string;
};
/**
 * A form that saves with a mutation. It waits for files, shows the server's
 * messages on their fields, and knows what is unsaved.
 */
export declare const useOperationForm: <Schema extends RecordFormSchema, Result>({ schema, fields, initialValues, defaultDraft, mode, mutationFn, onSuccess, invalidateKeys, resetOnSuccess, isExtraDirty, mapServerErrors, guard: guardOptions, busyMessage, }: UseOperationFormOptions<Schema, Result>) => {
    /** Everything from `useRecordForm`, with the server's messages mixed in. */
    form: RecordFormState<Schema>;
    /** Spread on a `RecordForm`. For your own markup, use `form`. */
    formProps: {
        schema: Schema;
        fields: readonly import("../ui/index.js").RecordFormField<keyof RecordFormInput<Schema> & string>[];
        form: RecordFormState<Schema>;
        waitingFor: string | undefined;
    };
    /** Pass to a `FileField`. Saving waits while it is true. */
    onBusy: (busy: boolean) => void;
    /** The same, for a form with several `FileField`s. */
    getBusyProps: (name: string) => {
        onBusy: (busy: boolean) => void;
    };
    /** Files upload or get read. */
    isBusy: boolean;
    /** Pass to a `Drawer` or `Dialog` as `dirty`. */
    isDirty: boolean;
    canSubmit: boolean;
    /** Resolves to true when it was saved. */
    submit: () => Promise<boolean>;
    reset: () => void;
    /** Render `guard.dialog` when you turn `guard` on. */
    guard: import("./useUnsavedChangesGuard.js").UnsavedChangesGuard;
    /** The TanStack mutation, for anything not covered here. */
    mutation: import("@tanstack/react-query").UseMutationResult<Result, Error, RecordFormOutput<Schema>, unknown>;
};
export type OperationForm<Schema extends RecordFormSchema, Result> = ReturnType<typeof useOperationForm<Schema, Result>>;
