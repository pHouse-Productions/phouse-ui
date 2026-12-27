import { useRef, useState } from "react";
import {
  areValuesEqual,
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

/** What `useRecordForm` returns, for a `RecordForm` that you control. */
export type RecordFormState<
  Schema extends RecordFormSchema,
  TValues extends Readonly<Record<string, unknown>> = Record<
    string,
    string | boolean
  >,
> = {
  /** What each control holds. */
  draft: RecordFormDraft<TValues>;
  setValue: (
    name: keyof RecordFormInput<Schema> & string,
    value: unknown,
  ) => void;
  /** Shows the field's error from now on. Call it when the field loses focus. */
  blurField: (name: keyof RecordFormInput<Schema> & string) => void;
  /** Messages by field, for fields someone left or tried to submit. */
  errors: RecordFormErrors;
  /** A problem with the whole form or with saving it. */
  submitError: string | null;
  isValid: boolean;
  /** The draft differs from the initial or last submitted values. */
  isDirty: boolean;
  isSubmitting: boolean;
  /** Increments on each `reset()` so companions like `useAiFormFill` can reset too. */
  resetCount: number;
  /** Checks, then submits once. Resolves to true when it was saved. */
  handleSubmit: (
    options?: Pick<UseRecordFormOptions<Schema>, "onInvalid">,
  ) => Promise<boolean>;
  /** Goes back to the current `initialValues`. */
  reset: () => void;
};

const isSameDraft = (
  a: Readonly<Record<string, unknown>>,
  b: Readonly<Record<string, unknown>>,
) =>
  Object.keys({ ...a, ...b }).every((name) => areValuesEqual(a[name], b[name]));

/**
 * Draft state and checks for a form with a Zod schema. Numbers stay text while
 * someone types, custom fields hold arbitrary values, and `onSubmit` gets parsed values.
 */
export function useRecordForm<
  Schema extends RecordFormSchema,
  TValues extends Readonly<Record<string, unknown>> = Record<
    string,
    string | boolean
  >,
>(options: UseRecordFormOptions<Schema>): RecordFormState<Schema, TValues>;
export function useRecordForm({
  schema,
  fields,
  initialValues,
  onSubmit,
  onInvalid,
  resetOnSubmit = false,
}: UseRecordFormOptions<RecordFormSchema>): RecordFormState<
  RecordFormSchema,
  Record<string, unknown>
> {
  type Name = keyof RecordFormInput<RecordFormSchema> & string;
  const [draft, setDraft] = useState<Readonly<Record<string, unknown>>>(() =>
    createDraft<Record<string, unknown>>(fields, initialValues),
  );
  const [saved, setSaved] = useState(draft);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const running = useRef(false);

  const result = validateDraft(schema, fields, draft);
  const allErrors: RecordFormErrors = result.success ? {} : result.errors;
  const errors: RecordFormErrors = Object.fromEntries(
    Object.entries(allErrors).filter(([name]) => touched.has(name)),
  );

  const blurField = (...names: Name[]) =>
    setTouched((current) => new Set([...current, ...names]));
  const reset = () => {
    const next = createDraft<Record<string, unknown>>(fields, initialValues);
    setDraft(next);
    setSaved(next);
    setTouched(new Set());
    setSubmitError(null);
    setResetCount((count) => count + 1);
  };

  return {
    draft,
    setValue: (name: Name, value: unknown) => {
      setDraft((current) => ({ ...current, [name]: value }));
      setSubmitError(null);
    },
    blurField: (name: Name) => blurField(name),
    errors,
    submitError,
    isValid: result.success,
    isDirty: !isSameDraft(draft, saved),
    isSubmitting,
    resetCount,
    handleSubmit: async ({
      onInvalid: onInvalidHere = onInvalid,
    }: Pick<
      UseRecordFormOptions<RecordFormSchema>,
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
    reset,
  };
}
