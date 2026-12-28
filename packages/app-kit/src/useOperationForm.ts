import {
  useRecordForm,
  type RecordFormInput,
  type RecordFormOutput,
  type RecordFormSchema,
  type RecordFormState,
  type UseRecordFormOptions,
} from "@phouse/ui";
import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  describeError,
  getServerFormErrors,
  type ServerFormErrors,
} from "./queryErrors";
import {
  useUnsavedChangesGuard,
  type UnsavedChangesGuardOptions,
} from "./useUnsavedChangesGuard";

export type UseOperationFormOptions<
  Schema extends RecordFormSchema,
  Result,
> = Pick<
  UseRecordFormOptions<Schema>,
  "schema" | "fields" | "initialValues" | "defaultDraft" | "mode"
> & {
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

const noErrors: ServerFormErrors = { fields: {} };

/**
 * A form that saves with a mutation. It waits for files, shows the server's
 * messages on their fields, and knows what is unsaved.
 */
export const useOperationForm = <Schema extends RecordFormSchema, Result>({
  schema,
  fields,
  initialValues,
  defaultDraft,
  mode,
  mutationFn,
  onSuccess,
  invalidateKeys = [],
  resetOnSuccess = true,
  isExtraDirty = false,
  mapServerErrors = getServerFormErrors,
  guard: guardOptions = false,
  busyMessage = "Wait until your files are ready.",
}: UseOperationFormOptions<Schema, Result>) => {
  type Name = keyof RecordFormInput<Schema> & string;
  const queryClient = useQueryClient();
  const mutation = useMutation({ mutationFn });
  const [serverErrors, setServerErrors] = useState(noErrors);
  const saved = useRef<{ result: Result; values: RecordFormOutput<Schema> }>(
    null,
  );

  // The ref counts at once, for a submit in the same moment.
  const busyNow = useRef(new Set<string>());
  const [isBusy, setBusy] = useState(false);
  const reportBusy = (name: string, busy: boolean) => {
    if (busy) busyNow.current.add(name);
    else busyNow.current.delete(name);
    setBusy(busyNow.current.size > 0);
  };

  const isFieldName = (name: string) =>
    fields.some((field) => field.name === name);
  const readServerErrors = (error: unknown): ServerFormErrors => {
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
  const goToField = useRef<((name: Name) => void) | undefined>(undefined);
  const refused = useRef<Name>(undefined);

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
      } catch (error) {
        const found = readServerErrors(error);
        setServerErrors(found);
        refused.current = fields.find(({ name }) => found.fields[name])?.name;
        throw error;
      }
    },
  });
  useEffect(() => {
    if (form.isSubmitting || refused.current === undefined) return;
    goToField.current?.(refused.current);
    refused.current = undefined;
  }, [form.isSubmitting]);
  const isDirty = form.isDirty || isExtraDirty;
  const guard = useUnsavedChangesGuard(
    guardOptions !== false && isDirty,
    typeof guardOptions === "object" ? guardOptions : undefined,
  );

  const handleSubmit: RecordFormState<Schema>["handleSubmit"] = async (
    options,
  ) => {
    if (busyNow.current.size > 0) return false;
    goToField.current = options?.onInvalid;
    if (!(await form.handleSubmit(options))) return false;
    for (const queryKey of invalidateKeys)
      void queryClient.invalidateQueries({ queryKey });
    // The screen may leave before React has seen that nothing is unsaved.
    guard.allowLeave();
    if (saved.current) onSuccess?.(saved.current.result, saved.current.values);
    return true;
  };

  const state: RecordFormState<Schema> = {
    ...form,
    setValue: (name: Name, value, options) => {
      form.setValue(name, value, options);
      // Also what the server said about its rows, such as "lines.0.amount".
      setServerErrors((current) => ({
        fields: Object.fromEntries(
          Object.entries(current.fields).filter(
            ([key]) => key !== name && !key.startsWith(`${name}.`),
          ),
        ),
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
    onBusy: (busy: boolean) => reportBusy("files", busy),
    /** The same, for a form with several `FileField`s. */
    getBusyProps: (name: string) => ({
      onBusy: (busy: boolean) => reportBusy(name, busy),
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

export type OperationForm<Schema extends RecordFormSchema, Result> = ReturnType<
  typeof useOperationForm<Schema, Result>
>;
