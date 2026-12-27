import { useRef, useState } from "react";
import {
  createDraft,
  validateDraft,
  type RecordFormDraft,
  type RecordFormErrors,
  type RecordFormField,
  type RecordFormInput,
  type RecordFormOutput,
  type RecordFormSchema,
} from "../components/recordFormModel";

export type UseRecordFormOptions<Schema extends RecordFormSchema> = {
  schema: Schema;
  fields: readonly RecordFormField<keyof RecordFormInput<Schema> & string>[];
  initialValues?: Partial<RecordFormInput<Schema>>;
  /** Receives parsed schema output. A rejected promise sets `submitError`. */
  onSubmit: (values: RecordFormOutput<Schema>) => void | Promise<void>;
  /** Runs on a failed check with the first field to fix, for moving focus. */
  onInvalid?: (name: keyof RecordFormInput<Schema> & string) => void;
  /** Goes back to `initialValues` after a successful submit. */
  resetOnSubmit?: boolean;
};

const isSameDraft = (a: RecordFormDraft, b: RecordFormDraft) =>
  Object.keys({ ...a, ...b }).every((name) => a[name] === b[name]);

/**
 * Draft state and checks for a form with a Zod schema. Numbers stay text while
 * someone types, and `onSubmit` gets parsed values.
 */
export const useRecordForm = <Schema extends RecordFormSchema>({
  schema,
  fields,
  initialValues,
  onSubmit,
  onInvalid,
  resetOnSubmit = false,
}: UseRecordFormOptions<Schema>) => {
  type Name = keyof RecordFormInput<Schema> & string;
  const [draft, setDraft] = useState(() => createDraft(fields, initialValues));
  const [saved, setSaved] = useState(draft);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);
  const running = useRef(false);

  const result = validateDraft(schema, fields, draft);
  const allErrors: RecordFormErrors = result.success ? {} : result.errors;
  const errors: RecordFormErrors = Object.fromEntries(
    Object.entries(allErrors).filter(([name]) => touched.has(name)),
  );

  const blurField = (...names: Name[]) =>
    setTouched((current) => new Set([...current, ...names]));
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
    setValue: (name: Name, value: string | boolean) => {
      setDraft((current) => ({ ...current, [name]: value }));
      setSubmitError(null);
    },
    /** Shows the field's error from now on. Call it when the field loses focus. */
    blurField: (name: Name) => blurField(name),
    /** Messages by field, for fields someone left or tried to submit. */
    errors,
    /** A problem with the whole form or with saving it. */
    submitError,
    isValid: result.success,
    /** The draft differs from the initial or last submitted values. */
    isDirty: !isSameDraft(draft, saved),
    isSubmitting,
    /** Checks, then submits once. Resolves to true when it was saved. */
    handleSubmit: async ({
      onInvalid: onInvalidHere = onInvalid,
    }: Pick<
      UseRecordFormOptions<Schema>,
      "onInvalid"
    > = {}): Promise<boolean> => {
      if (running.current) return false;
      blurField(...fields.map(({ name }) => name));
      if (!result.success) {
        const first = fields.find(({ name }) => result.errors[name]);
        if (first) onInvalidHere?.(first.name);
        setSubmitError(result.formError);
        return false;
      }
      running.current = true;
      setSubmitting(true);
      setSubmitError(null);
      try {
        await onSubmit(result.data);
        if (resetOnSubmit) reset();
        else setSaved(draft);
        return true;
      } catch {
        setSubmitError("Your changes were not saved. Try again.");
        return false;
      } finally {
        running.current = false;
        setSubmitting(false);
      }
    },
    /** Goes back to the current `initialValues`. */
    reset,
  };
};

/** What `useRecordForm` returns, for a `RecordForm` that you control. */
export type RecordFormState<Schema extends RecordFormSchema> = ReturnType<
  typeof useRecordForm<Schema>
>;
