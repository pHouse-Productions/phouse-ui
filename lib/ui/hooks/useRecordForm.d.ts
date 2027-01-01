import { type RecordFormDraft, type RecordFormErrors, type RecordFormField, type RecordFormInput, type RecordFormMode, type RecordFormOutput, type RecordFormSchema } from "../components/recordFormModel.js";
export type UseRecordFormOptions<Schema extends RecordFormSchema> = {
    schema: Schema;
    fields: readonly RecordFormField<keyof RecordFormInput<Schema> & string>[];
    initialValues?: Partial<RecordFormInput<Schema>>;
    /**
     * Defaults for a new record, which may arrive or change later. They go over
     * `initialValues`, but never over a field that a person or AI has set. Not used
     * when `mode` is `edit`.
     */
    defaultDraft?: Partial<RecordFormInput<Schema>>;
    /** `edit` locks fields with `disabledOnEdit`. Defaults to `create`. */
    mode?: RecordFormMode;
    /** Receives parsed schema output. A rejected promise sets `submitError`. */
    onSubmit: (values: RecordFormOutput<Schema>) => void | Promise<void>;
    /** Runs on a failed check with the first field to fix, for moving focus. */
    onInvalid?: (name: keyof RecordFormInput<Schema> & string, 
    /** The exact field when it is in a row, such as "lines.0.amount". */
    path?: string) => void;
    /** Goes back to `initialValues` after a successful submit. */
    resetOnSubmit?: boolean;
    /**
     * Turns what `onSubmit` threw into words for people, shown as `submitError`.
     * Without it, or without an answer, the message is a general one.
     */
    formatError?: (error: unknown) => string | undefined;
    /**
     * Something outside `fields` changed too, such as a picked file. Counts towards
     * `isDirty`. You own it, so set it to false after a save or a reset.
     */
    extraDirty?: boolean;
};
export type SetValueOptions = {
    /**
     * Puts back a value from before a suggestion. If nobody had set the field then,
     * `defaultDraft` may fill it in again, and a default that arrived since is used.
     */
    release?: boolean;
};
/** What `useRecordForm` returns, for a `RecordForm` that you control. */
export type RecordFormState<Schema extends RecordFormSchema, TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>> = {
    /** What each control holds. */
    draft: RecordFormDraft<TValues>;
    setValue: (name: keyof RecordFormInput<Schema> & string, value: unknown, options?: SetValueOptions) => void;
    /** Shows the field's error from now on. Call it when the field loses focus. */
    blurField: (name: keyof RecordFormInput<Schema> & string) => void;
    /** Messages by field, for fields someone left or tried to submit. */
    errors: RecordFormErrors;
    /** A problem with the whole form or with saving it. */
    submitError: string | null;
    isValid: boolean;
    /** The draft differs from the initial or last submitted values, or `extraDirty` is on. */
    isDirty: boolean;
    isSubmitting: boolean;
    /** Increments on each `reset()` so companions like `useAiFormFill` can reset too. */
    resetCount: number;
    mode?: RecordFormMode;
    /** What the form started with, when it has a `defaultDraft`. */
    seededValues?: Readonly<Record<string, unknown>>;
    /**
     * Checks, then submits once. Resolves to true when it was saved, and to false when
     * `reset` ran before the save ended.
     */
    handleSubmit: (options?: Pick<UseRecordFormOptions<Schema>, "onInvalid">) => Promise<boolean>;
    /** Goes back to the current `initialValues`, and ignores a save that still runs. */
    reset: () => void;
};
/**
 * Draft state and checks for a form with a Zod schema. Numbers stay text while
 * someone types, custom fields hold arbitrary values, and `onSubmit` gets parsed values.
 */
export declare function useRecordForm<Schema extends RecordFormSchema, TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>>(options: UseRecordFormOptions<Schema>): RecordFormState<Schema, TValues>;
