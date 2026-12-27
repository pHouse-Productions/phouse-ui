import { type RecordFormField, type RecordFormInput, type RecordFormOutput, type RecordFormSchema } from "../components/recordFormModel.js";
export type UseRecordFormOptions<Schema extends RecordFormSchema, TValues extends Readonly<Record<string, unknown>> = RecordFormInput<Schema>> = {
    schema: Schema;
    fields: readonly RecordFormField<keyof RecordFormInput<Schema> & string>[];
    initialValues?: Partial<TValues>;
    /** Receives parsed schema output. A rejected promise sets `submitError`. */
    onSubmit: (values: RecordFormOutput<Schema>) => void | Promise<void>;
    /** Runs on a failed check with the first field to fix, for moving focus. */
    onInvalid?: (name: keyof RecordFormInput<Schema> & string) => void;
    /** Goes back to `initialValues` after a successful submit. */
    resetOnSubmit?: boolean;
};
/**
 * Draft state and checks for a form with a Zod schema. Numbers stay text while
 * someone types, custom fields hold arbitrary values, and `onSubmit` gets parsed values.
 */
export declare const useRecordForm: <Schema extends RecordFormSchema, TValues extends Readonly<Record<string, unknown>> = RecordFormInput<Schema>>({ schema, fields, initialValues, onSubmit, onInvalid, resetOnSubmit, }: UseRecordFormOptions<Schema, TValues>) => {
    /** What each control holds. */
    draft: Readonly<Partial<Record<keyof TValues & string, unknown>>>;
    setValue: (name: keyof RecordFormInput<Schema> & string, value: unknown) => void;
    /** Shows the field's error from now on. Call it when the field loses focus. */
    blurField: (name: keyof RecordFormInput<Schema> & string) => void;
    /** Messages by field, for fields someone left or tried to submit. */
    errors: Readonly<Record<string, string>>;
    /** A problem with the whole form or with saving it. */
    submitError: string | null;
    isValid: boolean;
    /** The draft differs from the initial or last submitted values. */
    isDirty: boolean;
    isSubmitting: boolean;
    /** Checks, then submits once. Resolves to true when it was saved. */
    handleSubmit: ({ onInvalid: onInvalidHere, }?: Pick<UseRecordFormOptions<Schema, TValues>, "onInvalid">) => Promise<boolean>;
    /** Goes back to the current `initialValues`. */
    reset: () => void;
};
/** What `useRecordForm` returns, for a `RecordForm` that you control. */
export type RecordFormState<Schema extends RecordFormSchema, TValues extends Readonly<Record<string, unknown>> = RecordFormInput<Schema>> = ReturnType<typeof useRecordForm<Schema, TValues>>;
