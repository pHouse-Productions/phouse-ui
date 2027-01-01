import { useEffect, useRef, useState } from "react";
import { getClearedNames } from "../components/fieldOrder";
import {
  applyFormMode,
  areValuesEqual,
  createDraft,
  getRows,
  isFieldVisible,
  resolveFields,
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
    options?: SetValueOptions,
  ) => void;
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
  handleSubmit: (
    options?: Pick<UseRecordFormOptions<Schema>, "onInvalid">,
  ) => Promise<boolean>;
  /** Goes back to the current `initialValues`, and ignores a save that still runs. */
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

const isInField = (path: string, name: string) =>
  path === name || path.startsWith(`${name}.`);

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
  fields: givenFields,
  initialValues,
  defaultDraft,
  mode = "create",
  onSubmit,
  onInvalid,
  resetOnSubmit = false,
  formatError,
  extraDirty = false,
}: UseRecordFormOptions<RecordFormSchema>): RecordFormState<
  RecordFormSchema,
  Record<string, unknown>
> {
  type Name = keyof RecordFormInput<RecordFormSchema> & string;
  const fields = resolveFields(schema, givenFields);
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
  // Values a field held while nobody had set it, with its default at that time.
  const unowned = useRef(
    new Map<string, { value: unknown; seed: unknown }[]>(),
  );
  const rememberUnowned = (
    names: readonly string[],
    values: Readonly<Record<string, unknown>>,
  ) => {
    for (const name of names) {
      if (!owned.current || owned.current.has(name)) continue;
      const others = (unowned.current.get(name) ?? []).filter(
        (item) => !areValuesEqual(item.value, values[name]),
      );
      const seed = seeded.current[name];
      unowned.current.set(name, [...others, { value: values[name], seed }]);
    }
  };
  const [saved, setSaved] = useState(draft);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const running = useRef(false);
  // A reset starts over, so a save that was still running then no longer counts.
  const submitGeneration = useRef(0);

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
    const applied = Object.fromEntries(
      changes.filter(([name]) => !keep.has(name)),
    );
    rememberUnowned(Object.keys(applied), latestDraft.getLatest());
    seeded.current = { ...seeded.current, ...Object.fromEntries(changes) };
    setSaved((current) => ({ ...current, ...applied }));
    latestDraft.update((current) => ({ ...current, ...applied }));
  });

  const result = validateDraft(schema, fields, draft);
  const allErrors: RecordFormErrors = result.success ? {} : result.errors;
  const errors: RecordFormErrors = Object.fromEntries(
    Object.entries(allErrors).filter(([name]) => touched.has(name)),
  );

  const blurField = (...names: string[]) =>
    setTouched((current) => new Set([...current, ...names]));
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
    setValue: (
      name: Name,
      given: unknown,
      { release = false }: SetValueOptions = {},
    ) => {
      const before = latestDraft.getLatest();
      const keep = owned.current;
      const origin =
        release && keep
          ? unowned.current
              .get(name)
              ?.find((item) => areValuesEqual(item.value, given))
          : undefined;
      const seed = seeded.current[name];
      const hasLateDefault =
        origin !== undefined && !areValuesEqual(origin.seed, seed);
      const value = hasLateDefault ? seed : given;
      const isUnowned =
        origin !== undefined ||
        (release && !keep?.has(name) && areValuesEqual(before[name], given));
      const dependents = areValuesEqual(before[name], value)
        ? []
        : getClearedNames(applyFormMode(fields, mode), name);
      const cleared = createDraft<Record<string, unknown>>(
        fields.filter((field) => dependents.includes(field.name)),
      );
      rememberUnowned([name, ...dependents], before);
      const next = { ...before, ...cleared, [name]: value };
      latestDraft.update(() => next);
      if (hasLateDefault)
        setSaved((current) => ({ ...current, [name]: value }));
      if (isUnowned) keep?.delete(name);
      else keep?.add(name);
      for (const dependent of dependents) keep?.delete(dependent);
      const isRows = fields.some(
        (field) => field.name === name && field.kind === "rows",
      );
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
        return new Set(
          [...moved].filter(
            (path) => !fresh.some((item) => isInField(path, item)),
          ),
        );
      });
      setSubmitError(null);
    },
    blurField: (name: Name) => blurField(name),
    errors,
    submitError,
    isValid: result.success,
    isDirty: Boolean(extraDirty) || !isSameDraft(draft, saved),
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
      blurField(
        ...fields
          .filter((field) => isFieldVisible(field, draft))
          .map(({ name }) => name),
        ...Object.keys(allErrors),
      );
      if (!result.success) {
        const paths = Object.keys(result.errors);
        for (const { name } of fields) {
          const path = paths.find((item) => isInField(item, name));
          if (path === undefined) continue;
          if (path === name) onInvalidHere?.(name);
          else onInvalidHere?.(name, path);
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
        if (!isCurrent()) return false;
        if (resetOnSubmit) reset();
        else {
          setSaved(draft);
          owned.current = null;
        }
        return true;
      } catch (err) {
        if (!isCurrent()) return false;
        const formatted = formatError?.(err)?.trim();
        setSubmitError(formatted || "Your changes were not saved. Try again.");
        return false;
      } finally {
        if (isCurrent()) {
          running.current = false;
          setSubmitting(false);
        }
      }
    },
    reset,
  };
}
