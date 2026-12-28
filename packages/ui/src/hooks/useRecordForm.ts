import { useEffect, useRef, useState } from "react";
import { getDependentNames } from "../components/fieldOrder";
import {
  areValuesEqual,
  createDraft,
  getRows,
  validateDraft,
  type RecordFormDraft,
  type RecordFormErrors,
  type RecordFormField,
  type RecordFormInput,
  type RecordFormMode,
  type RecordFormOutput,
  type RecordFormSchema,
} from "../components/recordFormModel";
import { useLatestState } from "./useLatestState";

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
  onInvalid?: (
    name: keyof RecordFormInput<Schema> & string,
    /** The exact field when it is in a row, such as "lines.0.amount". */
    path?: string,
  ) => void;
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
  mode?: RecordFormMode;
  /** What the form started with, when it has a `defaultDraft`. */
  seededValues?: Readonly<Record<string, unknown>>;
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

/** Leaves out defaults that have not arrived yet. */
const getDefined = (values: Readonly<Record<string, unknown>> = {}) =>
  Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  );

/**
 * Keeps "someone left this field" with its row after rows move or go away. A row
 * that was only edited is a new object in the same place.
 */
const moveTouched = (
  touched: ReadonlySet<string>,
  name: string,
  before: unknown,
  after: unknown,
): ReadonlySet<string> => {
  const [oldRows, newRows] = [getRows(before), getRows(after)];
  return new Set(
    [...touched].flatMap((path) => {
      if (!path.startsWith(`${name}.`)) return [path];
      const [index = "", ...inner] = path.slice(name.length + 1).split(".");
      const row = oldRows[Number(index)];
      const moved = row ? newRows.indexOf(row) : -1;
      if (moved >= 0) return [[name, moved, ...inner].join(".")];
      return oldRows.length === newRows.length ? [path] : [];
    }),
  );
};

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
  defaultDraft,
  mode = "create",
  onSubmit,
  onInvalid,
  resetOnSubmit = false,
}: UseRecordFormOptions<RecordFormSchema>): RecordFormState<
  RecordFormSchema,
  Record<string, unknown>
> {
  type Name = keyof RecordFormInput<RecordFormSchema> & string;
  const defaults = mode === "edit" ? {} : getDefined(defaultDraft);
  const createStart = () =>
    createDraft<Record<string, unknown>>(fields, {
      ...initialValues,
      ...defaults,
    });
  const [start] = useState(createStart);
  const latestDraft = useLatestState<Readonly<Record<string, unknown>>>(start);
  const draft = latestDraft.value;
  const seeded = useRef(start);
  // Fields that a person or AI has set. Null once saved, when no default fits.
  const owned = useRef<Set<string> | null>(new Set());
  const [saved, setSaved] = useState(draft);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const running = useRef(false);

  useEffect(() => {
    const keep = owned.current;
    if (!keep) return;
    const late = fields.filter(
      ({ name }) => defaults[name as string] !== undefined,
    );
    const changes = Object.entries(
      createDraft<Record<string, unknown>>(late, defaults),
    ).filter(([name, value]) => !areValuesEqual(value, seeded.current[name]));
    if (changes.length === 0) return;
    const values = Object.fromEntries(changes);
    seeded.current = { ...seeded.current, ...values };
    setSaved((current) => ({ ...current, ...values }));
    latestDraft.update((current) => ({
      ...current,
      ...Object.fromEntries(changes.filter(([name]) => !keep.has(name))),
    }));
  });

  const result = validateDraft(schema, fields, draft);
  const allErrors: RecordFormErrors = result.success ? {} : result.errors;
  const errors: RecordFormErrors = Object.fromEntries(
    Object.entries(allErrors).filter(([name]) => touched.has(name)),
  );

  const blurField = (...names: string[]) =>
    setTouched((current) => new Set([...current, ...names]));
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
    setValue: (name: Name, value: unknown) => {
      const before = latestDraft.getLatest();
      const dependents = areValuesEqual(before[name], value)
        ? []
        : getDependentNames(fields, name);
      const cleared = createDraft<Record<string, unknown>>(
        fields.filter((field) => dependents.includes(field.name)),
      );
      latestDraft.update(() => ({ ...before, ...cleared, [name]: value }));
      owned.current?.add(name);
      for (const dependent of dependents) owned.current?.delete(dependent);
      const isRows = fields.some(
        (field) => field.name === name && field.kind === "rows",
      );
      if (isRows || dependents.length > 0)
        setTouched((current) => {
          const kept = new Set(
            isRows ? moveTouched(current, name, before[name], value) : current,
          );
          // A cleared field starts over, without its old message.
          return new Set(
            [...kept].filter(
              (path) =>
                !dependents.some(
                  (item) => path === item || path.startsWith(`${item}.`),
                ),
            ),
          );
        });
      setSubmitError(null);
    },
    blurField: (name: Name) => blurField(name),
    errors,
    submitError,
    isValid: result.success,
    isDirty: !isSameDraft(draft, saved),
    isSubmitting,
    resetCount,
    mode,
    ...(defaultDraft && { seededValues: seeded.current }),
    handleSubmit: async ({
      onInvalid: onInvalidHere = onInvalid,
    }: Pick<
      UseRecordFormOptions<RecordFormSchema>,
      "onInvalid"
    > = {}): Promise<boolean> => {
      if (running.current) return false;
      blurField(...fields.map(({ name }) => name), ...Object.keys(allErrors));
      if (!result.success) {
        const paths = Object.keys(result.errors);
        for (const { name } of fields) {
          const path = paths.find(
            (item) => item === name || item.startsWith(`${name}.`),
          );
          if (path === undefined) continue;
          if (path === name) onInvalidHere?.(name);
          else onInvalidHere?.(name, path);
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
        if (resetOnSubmit) reset();
        else {
          setSaved(draft);
          owned.current = null;
        }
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
