import type { ReactNode } from "react";
import type { SearchFn } from "../hooks/useLatestSearch";
import {
  getItemSchema,
  isMarkdownField,
  unwrapSchema,
  type SchemaLayer,
} from "./fieldFormat";
import { formatCents, parseCents } from "./money";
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

type FieldSchema = {
  safeParse(value: unknown): { success: boolean; data?: unknown };
};
type Shape = Readonly<Record<string, FieldSchema>>;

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
  readonly shape: Shape;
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

/** Whether a form adds a record or changes one. */
export type RecordFormMode = "create" | "edit";

type FormValues = Readonly<Record<string, unknown>>;

/** Lets a field name its own value types and still fit a list of any fields. */
type FromValues<TValues, Args extends unknown[], Result> = {
  bivariant(values: TValues, ...args: Args): Result;
}["bivariant"];

type FieldBase<Name extends string, TValues = FormValues> = {
  name: Name;
  label: string;
  helperText?: string;
  /** Marks the label. The schema decides what is actually required. */
  required?: boolean;
  /** Shows the value but does not let anyone change it. */
  disabled?: boolean;
  /** Spans all columns when `RecordForm` renders in a responsive grid. */
  fullWidth?: boolean;
  /**
   * Fields this one depends on. When one of them changes, this one is cleared. AI
   * fill writes those first.
   */
  after?: string | readonly string[];
  /**
   * Leaves the field out while this is false. It gets what the controls hold. A
   * hidden field is not checked, and saves as blank.
   */
  when?: FromValues<TValues, [], boolean>;
  /** A remark that stays under the field, also beside an error. */
  note?:
    string | FromValues<TValues, [mode: RecordFormMode], string | undefined>;
  /** Shows the value but locks it when the form's `mode` is `edit`. */
  disabledOnEdit?: boolean;
};

/** Choices that load. Until they do, a select waits and a combobox says so. */
type AsyncOptions = {
  loading?: boolean;
  /** Why the choices did not load. */
  optionsError?: string | null;
  /** Adds a "Try again" button next to `optionsError`. */
  onRetryOptions?: () => void;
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

type RecordFormCustomFieldBase<
  Name extends string = string,
  TValues = FormValues,
> = FieldBase<Name, TValues> & {
  kind: "custom";
  type?: "custom";
  /** Initial value used when `initialValues[name]` is undefined. */
  defaultValue?: unknown;
  /**
   * Submits an empty string as null when the schema allows null. So does a value
   * nobody set, unless the schema lets it be missing.
   */
  blankAsNull?: boolean;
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

export type RecordFormCustomField<
  Name extends string = string,
  TValues = FormValues,
> = RecordFormCustomFieldBase<Name, TValues> & {
  /** Renders this field. Falls back to `RecordForm`'s `renderField` when omitted. */
  renderField?: (
    props: RecordFormFieldRenderProps<string, Record<string, unknown>>,
  ) => ReactNode;
};

/**
 * Money typed as "1,250.50" and kept as whole cents, so it never rounds. Check it
 * with `z.number().int()`. `initialValues` and a number from AI are cents too.
 */
export type RecordFormMoneyField<
  Name extends string = string,
  TValues = FormValues,
> = FieldBase<Name, TValues> & {
  kind: "money";
  type?: "money";
  placeholder?: string;
  /** Defaults to "$". */
  prefix?: string;
};

type RecordFormInputField<
  Name extends string = string,
  TValues = FormValues,
> = FieldBase<Name, TValues> & { kind?: undefined } & (
    | { type: "text" | "email"; placeholder?: string }
    | { type: "number"; placeholder?: string; prefix?: string }
    | { type: "textarea"; placeholder?: string; rows?: number }
    /** A growing text area across all columns. It says that Markdown works. */
    | { type: "markdown"; placeholder?: string; rows?: number }
    /** `markdown` when the schema has `.meta({ markdown: true })`, else `text`. */
    | { type?: undefined; placeholder?: string; rows?: number }
    | ({
        type: "select";
        options: readonly SelectOption[];
        placeholder?: string;
        searchable?: boolean;
      } & AsyncOptions)
    /** For long lists. Holds one value, and searches with `searchFn`. */
    | ({
        type: "combobox";
        options?: readonly SelectOption[];
        searchFn?: SearchFn<SelectOption>;
        /** Names a saved value that the choices may not have yet. */
        selectedOptions?: readonly SelectOption[];
        placeholder?: string;
        emptyText?: string;
      } & AsyncOptions)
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
  );

/** A field inside a row. It cannot hold rows or depend on other fields. */
export type RecordFormRowField<Name extends string = string> = (
  | RecordFormInputField<Name>
  | RecordFormMoneyField<Name>
  | RecordFormCustomField<Name>
) & { when?: undefined; after?: undefined };

/** Rows someone adds and removes. Check it with `z.array(z.object({ … }))`. */
export type RecordFormRowsField<
  Name extends string = string,
  TValues = FormValues,
> = FieldBase<Name, TValues> & {
  kind: "rows";
  type?: "rows";
  fields: readonly RecordFormRowField[];
  /** What one row is called, such as "Line". Defaults to "Row". */
  rowLabel?: string;
  /** Defaults to "Add line", from `rowLabel`. */
  addLabel?: string;
  /** What a new row starts with, in the schema's own values. */
  newRow?: FormValues;
  /** Keeps at least this many. A new form starts with them. */
  minRows?: number;
  maxRows?: number;
  /** Adds buttons that move a row up or down. */
  reorderable?: boolean;
};

export type RecordFormField<
  Name extends string = string,
  TValues = FormValues,
> =
  | RecordFormInputField<Name, TValues>
  | RecordFormMoneyField<Name, TValues>
  | RecordFormRowsField<Name, TValues>
  | RecordFormCustomField<Name, TValues>;

/** Messages by field name. One in a row has a path, such as "lines.0.amount". */
export type RecordFormErrors = Readonly<Record<string, string>>;

export type RecordFormResult<Output> =
  | { success: true; data: Output }
  | { success: false; errors: RecordFormErrors; formError: string | null };

export const isPlainObject = (
  value: unknown,
): value is Record<string, unknown> => {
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

export const isFieldVisible = (
  field: RecordFormField,
  values: FormValues,
): boolean => field.when?.(values) ?? true;

const resolveField = <Field extends RecordFormField>(
  schema: unknown,
  field: Field,
): Field => {
  if (field.kind === "rows") {
    const inner = resolveFields(
      getItemSchema(schema, field.name),
      field.fields,
    );
    return inner === field.fields ? field : { ...field, fields: inner };
  }
  if (field.kind !== undefined) return field;
  const type =
    field.type ?? (isMarkdownField(schema, field.name) ? "markdown" : "text");
  const fullWidth = field.fullWidth ?? (type === "markdown" || undefined);
  return type === field.type && fullWidth === field.fullWidth
    ? field
    : { ...field, type, fullWidth };
};

/**
 * Gives each field without a `type` one from the schema, also in rows. A `type` that is
 * there stays. Fields that need no change come back as they are.
 */
export const resolveFields = <Field extends RecordFormField>(
  schema: unknown,
  fields: readonly Field[],
): readonly Field[] => {
  const resolved = fields.map((field) => resolveField(schema, field));
  return resolved.some((field, index) => field !== fields[index])
    ? resolved
    : fields;
};

/** Locks the fields that may not change once the record exists. */
export const applyFormMode = <Field extends RecordFormField>(
  fields: readonly Field[],
  mode: RecordFormMode,
): readonly Field[] =>
  mode === "create"
    ? fields
    : fields.map((field) => ({
        ...field,
        ...(field.kind === "rows" && {
          fields: applyFormMode(field.fields, mode),
        }),
        ...(field.disabledOnEdit && { disabled: true }),
      }));

/** The rows a draft holds. */
export const getRows = (value: unknown): readonly FormValues[] =>
  Array.isArray(value) ? value.filter(isPlainObject) : [];

/** One row as its controls hold it. It keeps what they do not show, such as an id. */
export const createRow = (
  { fields }: RecordFormRowsField,
  values: FormValues = {},
): FormValues => ({
  ...values,
  ...createDraft<Record<string, unknown>>(fields, values),
});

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
    else if (field.kind === "rows")
      out[field.name] = Array.isArray(value)
        ? getRows(value).map((row) => createRow(field, row))
        : Array.from({ length: field.minRows ?? 0 }, () =>
            createRow(field, field.newRow),
          );
    else if (field.kind === "money" && typeof value === "number")
      out[field.name] = formatCents(value);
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
 * time becomes null when the schema only allows that, and so does a hidden field.
 * Custom fields pass through, except a blank one with `blankAsNull`.
 */
export const coerceDraft = (
  schema: RecordFormSchema,
  fields: readonly RecordFormField[],
  draft: Readonly<Record<string, unknown>>,
): Record<string, unknown> =>
  coerceFields(getShape(schema), resolveFields(schema, fields), draft);

const coerceFields = (
  shape: Shape | undefined,
  fields: readonly RecordFormField[],
  draft: FormValues,
): Record<string, unknown> =>
  Object.fromEntries(
    fields.map((field) => {
      const { name } = field;
      const value = draft[name];
      if (!isFieldVisible(field, draft))
        return [name, getBlankValue(shape, name)];
      if (field.kind === "custom")
        return [
          name,
          field.blankAsNull &&
          (value === "" ||
            (value === undefined && !accepts(shape, name, undefined))) &&
          allowsNull(shape, name)
            ? null
            : value,
        ];
      if (field.kind === "rows") {
        const rowShape = getRowShape(shape?.[name]);
        return [
          name,
          getRows(value).map((row) => ({
            ...row,
            ...coerceFields(rowShape, field.fields, row),
          })),
        ];
      }
      if (typeof value !== "string") return [name, value];
      if (field.kind === "money")
        return [name, parseCents(value) ?? getBlankValue(shape, name)];
      const { type } = field;
      if (type === "number") return [name, parseNumber(value)];
      if (type === "select") return [name, value === "" ? undefined : value];
      if (type === "date" || type === "time" || type === "combobox")
        return [name, value === "" ? getBlankValue(shape, name) : value];
      const text =
        type === "textarea" || type === "markdown" ? value : value.trim();
      const acceptsBlank = accepts(shape, name, undefined);
      return [name, text.trim() === "" && acceptsBlank ? undefined : text];
    }),
  );

const getShape = (
  schema: unknown,
  seen: WeakSet<object> = new WeakSet(),
): Shape | undefined => {
  if (typeof schema !== "object" || schema === null || seen.has(schema))
    return undefined;
  seen.add(schema);
  const layer = schema as {
    shape?: Shape;
    innerType?: () => unknown;
    in?: unknown;
    out?: unknown;
    _def?: { schema?: unknown; in?: unknown; out?: unknown };
  };
  if (layer.shape) return layer.shape;
  if (typeof layer.innerType === "function")
    return getShape(layer.innerType(), seen);
  if (layer.in) {
    const inShape = getShape(layer.in, seen);
    if (inShape) return inShape;
  }
  if (layer.out) {
    const outShape = getShape(layer.out, seen);
    if (outShape) return outShape;
  }
  if (layer._def?.schema) return getShape(layer._def.schema, seen);
  if (layer._def?.in) {
    const inShape = getShape(layer._def.in, seen);
    if (inShape) return inShape;
  }
  if (layer._def?.out) return getShape(layer._def.out, seen);
  return undefined;
};

/** The fields of one row, looking through `.optional()`, `.default()` and `.refine()`. */
const getRowShape = (schema: FieldSchema | undefined): Shape | undefined => {
  let current = schema as SchemaLayer | undefined;
  // `z.lazy()` can lead back to itself.
  const seen = new WeakSet<object>();
  while (current && !current.element) {
    if (seen.has(current)) return undefined;
    seen.add(current);
    current = unwrapSchema(current);
  }
  const row = current?.element;
  return row ? getShape(row) : undefined;
};

const accepts = (shape: Shape | undefined, name: string, value: unknown) =>
  shape?.[name]?.safeParse(value).success ?? false;

/** `z.coerce.string()` also takes null, but only to turn it into the text "null". */
const allowsNull = (shape: Shape | undefined, name: string) => {
  const result = shape?.[name]?.safeParse(null);
  return result?.success === true && result.data !== "null";
};

const getBlankValue = (shape: Shape | undefined, name: string) =>
  !accepts(shape, name, undefined) && accepts(shape, name, null)
    ? null
    : undefined;

/** How each Zod version changes an object schema that keeps its own checks. */
type ExtendableSchema = {
  shape: Readonly<Record<string, { optional(): FieldSchema }>>;
  extend(shape: Shape): RecordFormSchema;
  /** Zod 4. There `extend` refuses a schema with `.refine()`. */
  safeExtend?(shape: Shape): RecordFormSchema;
};
type RebuildableSchema = {
  _def: object;
  constructor: new (definition: object) => RecordFormSchema;
};

/** The same schema and checks, but these fields may be missing. */
const withoutRequired = (
  schema: RecordFormSchema,
  names: readonly string[],
): RecordFormSchema => {
  const customRelax = (
    schema as {
      __phouseRelax?: (
        relax: (inner: RecordFormSchema) => RecordFormSchema,
      ) => RecordFormSchema;
    }
  ).__phouseRelax;
  if (typeof customRelax === "function") {
    return customRelax((inner) => withoutRequired(inner, names));
  }
  if (!("shape" in schema)) {
    if ("innerType" in schema && typeof schema.innerType === "function") {
      const refined = schema as unknown as Partial<RebuildableSchema>;
      if (
        refined._def &&
        typeof refined.constructor === "function" &&
        (refined.constructor as unknown) !== Object
      ) {
        return new refined.constructor({
          ...refined._def,
          schema: withoutRequired(schema.innerType(), names),
        });
      }
      return withoutRequired(schema.innerType(), names);
    }
    // Zod 4 pipes (e.g. `.transform()` or `z.preprocess()`): relax whichever side holds the object shape.
    const pipe = schema as unknown as {
      in?: RecordFormSchema;
      out?: RecordFormSchema;
    };
    if (pipe.in && getShape(pipe.in)) {
      const relaxedIn = withoutRequired(pipe.in, names);
      return {
        _input: schema._input,
        _output: schema._output,
        shape: getShape(relaxedIn) ?? {},
        safeParse: (value, params) => {
          const parsedIn = relaxedIn.safeParse(value, params);
          if (!parsedIn.success) return parsedIn;
          if (typeof pipe.out?.safeParse === "function") {
            return pipe.out.safeParse(parsedIn.data, params);
          }
          return parsedIn;
        },
      };
    }
    if (pipe.in && pipe.out && getShape(pipe.out)) {
      const relaxedOut = withoutRequired(pipe.out, names);
      return {
        _input: schema._input,
        _output: schema._output,
        shape: getShape(relaxedOut) ?? {},
        safeParse: (value, params) => {
          const parsedIn = pipe.in!.safeParse(value, params);
          if (!parsedIn.success) return parsedIn;
          return relaxedOut.safeParse(parsedIn.data, params);
        },
      };
    }
    return schema;
  }
  const object = schema as unknown as ExtendableSchema;
  const optional = Object.fromEntries(
    names.flatMap((name) => {
      const field = object.shape[name];
      return field ? [[name, field.optional()]] : [];
    }),
  );
  return object.safeExtend?.(optional) ?? object.extend(optional);
};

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
  if (field.kind === "rows")
    return getRows(value).length === 0 ? `Add ${label}` : undefined;
  if (field.type === "select" || field.type === "combobox")
    return `Choose ${label}`;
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
  if (field.kind === "money")
    return issue.code === "invalid_type"
      ? "Enter an amount like 1,250.50"
      : undefined;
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
  /** The field a problem belongs to, which may be inside a row. */
  const locate = ([name, index, inner]: readonly PropertyKey[] = []) => {
    const field = fields.find((item) => item.name === name);
    if (!field || !isFieldVisible(field, draft)) return undefined;
    if (field.kind !== "rows" || typeof index !== "number")
      return { key: field.name, field, values: draft };
    const rowField = field.fields.find((item) => item.name === inner);
    const row = `${field.name}.${index}`;
    return {
      key: rowField ? `${row}.${rowField.name}` : row,
      field: rowField,
      values: getRows(draft[field.name])[index] ?? {},
    };
  };
  const describe = (issue: RawIssue) => {
    const found = locate(issue.path);
    return found?.field && describeIssue(issue, found.field, found.values);
  };
  const isDefaultMessage = (issue: RawIssue, message: string) =>
    zod3Default.test(message) ||
    (message.startsWith("Array must ") &&
      locate(issue.path)?.field?.kind === "rows");
  const input = coerceDraft(schema, fields, draft);
  const shape = getShape(schema);
  // Nobody can fill in a field that is not there.
  const hidden = fields
    .filter(
      (field) =>
        !isFieldVisible(field, draft) &&
        !accepts(shape, field.name, input[field.name]),
    )
    .map(({ name }) => name);
  const checked = hidden.length > 0 ? withoutRequired(schema, hidden) : schema;
  const result = checked.safeParse(input, {
    error: describe,
    errorMap: (issue, { data, defaultError }) => ({
      message:
        (isDefaultMessage(issue, defaultError)
          ? describe({ ...issue, input: data })
          : undefined) ?? defaultError,
    }),
  });
  if (result.success)
    return { success: true, data: result.data as RecordFormOutput<Schema> };

  const errors: Record<string, string> = {};
  let formError: string | null = null;
  for (const issue of result.error.issues) {
    const found = locate(issue.path);
    if (!found) formError ??= issue.message;
    // The first problem per field is the one to fix first.
    else errors[found.key] ??= issue.message;
  }
  return { success: false, errors, formError };
};
