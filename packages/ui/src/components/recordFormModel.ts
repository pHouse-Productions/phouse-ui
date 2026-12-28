import type { ReactNode } from "react";
import type { SelectOption } from "./selectOptions";

/** The parts of a problem that Zod 3 and Zod 4 both report. */
type SchemaIssue = { path: readonly PropertyKey[]; message: string };

/** A problem before it has a message. Every part may be missing. */
type RawIssue = {
  code?: string;
  path?: readonly PropertyKey[];
  /** Zod 4 puts the checked value here. Zod 3 passes it separately. */
  input?: unknown;
  /** The failed text format in Zod 4, such as `email`. */
  format?: unknown;
  /** The failed text format in Zod 3. */
  validation?: unknown;
};

/** Each Zod version reads its own key and ignores the other. */
type ParseParams = {
  /** Zod 4. */
  error?: (issue: RawIssue) => string | undefined;
  /** Zod 3. */
  errorMap?: (
    issue: RawIssue,
    context: { data: unknown; defaultError: string },
  ) => { message: string };
};

type FieldSchema = { safeParse(value: unknown): { success: boolean } };

type SchemaBase = {
  readonly _input: Readonly<Record<string, unknown>>;
  readonly _output: unknown;
  safeParse(
    value: unknown,
    params?: ParseParams,
  ):
    | { success: true; data: unknown }
    | { success: false; error: { issues: readonly SchemaIssue[] } };
};

type ObjectSchema = SchemaBase & {
  readonly shape: Readonly<Record<string, FieldSchema>>;
};

/** What `.refine()` on an object returns in Zod 3. Zod 4 keeps the object. */
type RefinedSchema = SchemaBase & {
  innerType(): ObjectSchema | RefinedSchema;
};

/**
 * A `z.object(...)` from Zod 3 or Zod 4, with or without `.refine()`. It names only
 * what both versions have, so this package works with the one your app installs.
 */
export type RecordFormSchema = ObjectSchema | RefinedSchema;

/** What the schema takes. The same as `z.input`. */
export type RecordFormInput<Schema extends RecordFormSchema> = Schema["_input"];
/** What the schema returns. The same as `z.output`. */
export type RecordFormOutput<Schema extends RecordFormSchema> =
  Schema["_output"];

type FieldBase<Name extends string> = {
  name: Name;
  label: string;
  helperText?: string;
  /** Marks the label. The schema decides what is actually required. */
  required?: boolean;
  /** Shows the value but does not let anyone change it. */
  disabled?: boolean;
  /** Spans all columns when `RecordForm` renders in a responsive grid. */
  fullWidth?: boolean;
  /** Fields this one depends on. AI fill writes those first. */
  after?: string | readonly string[];
};

export type RecordFormDraftValue<
  TValues extends Readonly<Record<string, unknown>> = Record<
    string,
    string | boolean
  >,
> = [keyof TValues & string] extends [never]
  ? string | boolean
  : string | boolean | TValues[keyof TValues & string];

/** What controls hold while someone edits. Defaults to `Record<string, string | boolean>`; pass `TValues` for richer custom field values. */
export type RecordFormDraft<
  TValues extends Readonly<Record<string, unknown>> = Record<
    string,
    string | boolean
  >,
> = Readonly<Record<string, RecordFormDraftValue<TValues>>>;

type RecordFormCustomFieldBase<Name extends string = string> =
  FieldBase<Name> & {
    kind: "custom";
    type?: "custom";
    /** Initial value used when `initialValues[name]` is undefined. */
    defaultValue?: unknown;
    /** Formats a draft value for AI suggestion "Was …" descriptions. */
    formatValue?: (value: unknown) => string;
  };

export type RecordFormFieldRenderProps<
  Name extends string = string,
  TValues extends Readonly<Record<string, unknown>> = Record<string, unknown>,
> = {
  field: RecordFormCustomFieldBase<Name>;
  value: unknown;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  error: string | undefined;
  disabled: boolean;
  draft: RecordFormDraft<TValues>;
};

export type RecordFormCustomField<Name extends string = string> =
  RecordFormCustomFieldBase<Name> & {
    /** Renders this field. Falls back to `RecordForm`'s `renderField` when omitted. */
    renderField?: (
      props: RecordFormFieldRenderProps<string, Record<string, unknown>>,
    ) => ReactNode;
  };

export type RecordFormField<Name extends string = string> =
  | (FieldBase<Name> & { kind?: undefined } & (
        | { type: "text" | "email"; placeholder?: string }
        | { type: "number"; placeholder?: string; prefix?: string }
        | { type: "textarea"; placeholder?: string; rows?: number }
        | {
            type: "select";
            options: readonly SelectOption[];
            placeholder?: string;
            searchable?: boolean;
          }
        | { type: "switch" }
        /** Holds `YYYY-MM-DD`. Check it with `z.iso.date()`. */
        | {
            type: "date";
            placeholder?: string;
            min?: string;
            max?: string;
            /** Your server's date. Defaults to today on this device. */
            today?: string;
            stepper?: boolean;
          }
        /** Holds 24-hour `HH:mm`. Check it with `z.iso.time({ precision: -1 })`. */
        | {
            type: "time";
            placeholder?: string;
            min?: string;
            max?: string;
            stepMinutes?: number;
          }
      ))
  | RecordFormCustomField<Name>;

export type RecordFormErrors = Readonly<Record<string, string>>;

export type RecordFormResult<Output> =
  | { success: true; data: Output }
  | { success: false; errors: RecordFormErrors; formError: string | null };

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== "object" || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/** Cycle-safe structural equality for primitives, Dates, arrays and plain objects. */
export const areValuesEqual = (
  a: unknown,
  b: unknown,
  seen: WeakMap<object, WeakSet<object>> = new WeakMap(),
): boolean => {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date)
    return Object.is(a.getTime(), b.getTime());
  if (
    typeof a !== "object" ||
    a === null ||
    typeof b !== "object" ||
    b === null
  )
    return false;
  let seenForA = seen.get(a);
  if (seenForA?.has(b)) return true;
  if (!seenForA) {
    seenForA = new WeakSet();
    seen.set(a, seenForA);
  }
  seenForA.add(b);
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    return a.every((item, index) => areValuesEqual(item, b[index], seen));
  }
  if (!isPlainObject(a) || !isPlainObject(b)) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every(
    (key) => Object.hasOwn(b, key) && areValuesEqual(a[key], b[key], seen),
  );
};

export function createDraft<
  TValues extends Readonly<Record<string, unknown>> = Record<
    string,
    string | boolean
  >,
>(
  fields: readonly RecordFormField[],
  initialValues?: Readonly<Record<string, unknown>>,
): RecordFormDraft<TValues>;
export function createDraft(
  fields: readonly RecordFormField[],
  initialValues: Readonly<Record<string, unknown>> = {},
): Readonly<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    const value = initialValues[field.name];
    if (field.kind === "custom")
      out[field.name] = value !== undefined ? value : field.defaultValue;
    else if (field.type === "switch") out[field.name] = value === true;
    else
      out[field.name] =
        value === null || value === undefined ? "" : String(value);
  }
  return out;
}

/** Reads "1,250.50" as 1250.5. Returns undefined when blank, NaN when invalid. */
export const parseNumber = (text: string): number | undefined => {
  const cleaned = text.trim().replaceAll(",", "");
  return cleaned === "" ? undefined : Number(cleaned);
};

/**
 * Turns the draft into schema input. A blank optional field becomes undefined,
 * so `z.email().optional()` accepts it and `.default()` applies. A blank date or
 * time becomes null when the schema only allows that. Custom fields pass through.
 */
export const coerceDraft = (
  schema: RecordFormSchema,
  fields: readonly RecordFormField[],
  draft: Readonly<Record<string, unknown>>,
): Record<string, unknown> =>
  Object.fromEntries(
    fields.map((field) => {
      const value = draft[field.name];
      if (field.kind === "custom") return [field.name, value];
      const { name, type } = field;
      if (typeof value !== "string") return [name, value];
      if (type === "number") return [name, parseNumber(value)];
      if (type === "select") return [name, value === "" ? undefined : value];
      if (type === "date" || type === "time")
        return [name, value === "" ? getBlankValue(schema, name) : value];
      const text = type === "textarea" ? value : value.trim();
      const acceptsBlank = acceptsUndefined(schema, name);
      return [name, text.trim() === "" && acceptsBlank ? undefined : text];
    }),
  );

const getShape = (schema: RecordFormSchema): ObjectSchema["shape"] =>
  "shape" in schema ? schema.shape : getShape(schema.innerType());

const accepts = (schema: RecordFormSchema, name: string, value: unknown) =>
  getShape(schema)[name]?.safeParse(value).success ?? false;
const acceptsUndefined = (schema: RecordFormSchema, name: string): boolean =>
  accepts(schema, name, undefined);

const getBlankValue = (schema: RecordFormSchema, name: string) =>
  !acceptsUndefined(schema, name) && accepts(schema, name, null)
    ? null
    : undefined;

/** `invalid_format` in Zod 4, `invalid_string` in Zod 3. */
const isFormatIssue = ({ code }: RawIssue) =>
  code === "invalid_format" || code === "invalid_string";

/**
 * Zod 3 cannot say whether a message came from the schema, so this knows its own
 * English ones. Anything else was written by the app and has to stay.
 */
const zod3Default =
  /^(Required|Invalid( [a-z\d]+)?|Invalid enum value\. .+|Expected .+, received .+|(String|Number|Date) must .+)$/;

/**
 * Plain wording for failures the schema gives no message for. A message set in
 * the schema wins over this one.
 */
const describeIssue = (
  issue: RawIssue,
  field: RecordFormField,
  draft: Readonly<Record<string, unknown>>,
): string | undefined => {
  const label = field.label.toLowerCase();
  const value = draft[field.name];
  if (field.kind === "custom") {
    const empty =
      value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim() === "") ||
      (Array.isArray(value) && value.length === 0);
    return empty ? `Enter ${label}` : undefined;
  }
  if (field.type === "select") return `Choose ${label}`;
  const isBlank = typeof value === "string" && value.trim() === "";
  if (field.type === "date")
    return isBlank
      ? "Choose a date"
      : isFormatIssue(issue)
        ? "Choose a real date"
        : undefined;
  if (field.type === "time")
    return isBlank
      ? "Choose a time"
      : isFormatIssue(issue)
        ? "Choose a real time"
        : undefined;
  if (isBlank) return `Enter ${label}`;
  if (field.type === "number" && issue.code === "invalid_type")
    return Number.isNaN(issue.input) ? "Enter a number" : "Use a whole number";
  if (isFormatIssue(issue) && (issue.format ?? issue.validation) === "email")
    return "Enter an email address like name@example.com";
  return undefined;
};

export const validateDraft = <Schema extends RecordFormSchema>(
  schema: Schema,
  fields: readonly RecordFormField[],
  draft: Readonly<Record<string, unknown>>,
): RecordFormResult<RecordFormOutput<Schema>> => {
  const fieldAt = (path: readonly PropertyKey[] | undefined) =>
    fields.find(({ name }) => name === path?.[0]);
  const describe = (issue: RawIssue) => {
    const field = fieldAt(issue.path);
    return field && describeIssue(issue, field, draft);
  };
  const result = schema.safeParse(coerceDraft(schema, fields, draft), {
    error: describe,
    errorMap: (issue, { data, defaultError }) => ({
      message:
        (zod3Default.test(defaultError)
          ? describe({ ...issue, input: data })
          : undefined) ?? defaultError,
    }),
  });
  if (result.success) return { success: true, data: result.data };

  const errors: Record<string, string> = {};
  let formError: string | null = null;
  for (const issue of result.error.issues) {
    const field = fieldAt(issue.path);
    if (!field) formError ??= issue.message;
    // The first problem per field is the one to fix first.
    else errors[field.name] ??= issue.message;
  }
  return { success: false, errors, formError };
};
