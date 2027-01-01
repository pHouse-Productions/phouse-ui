import type { ReactNode } from "react";
import type { SearchFn } from "../hooks/useLatestSearch.js";
import type { SelectOption } from "./selectOptions.js";
/** The parts of a problem that Zod 3 and Zod 4 both report. */
type SchemaIssue = {
    path: readonly PropertyKey[];
    message: string;
};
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
    errorMap?: (issue: RawIssue, context: {
        data: unknown;
        defaultError: string;
    }) => {
        message: string;
    };
};
type FieldSchema = {
    safeParse(value: unknown): {
        success: boolean;
        data?: unknown;
    };
};
type Shape = Readonly<Record<string, FieldSchema>>;
type SchemaBase = {
    readonly _input: Readonly<Record<string, unknown>>;
    readonly _output: unknown;
    safeParse(value: unknown, params?: ParseParams): {
        success: true;
        data: unknown;
    } | {
        success: false;
        error: {
            issues: readonly SchemaIssue[];
        };
    };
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
export type RecordFormOutput<Schema extends RecordFormSchema> = Schema["_output"];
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
    note?: string | FromValues<TValues, [mode: RecordFormMode], string | undefined>;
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
export type RecordFormDraftValue<TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>> = [keyof TValues & string] extends [never] ? string | boolean : string | boolean | TValues[keyof TValues & string];
/** What controls hold while someone edits. Defaults to `Record<string, string | boolean>`; pass `TValues` for richer custom field values. */
export type RecordFormDraft<TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>> = Readonly<Record<string, RecordFormDraftValue<TValues>>>;
type RecordFormCustomFieldBase<Name extends string = string, TValues = FormValues> = FieldBase<Name, TValues> & {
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
export type RecordFormFieldRenderProps<Name extends string = string, TValues extends Readonly<Record<string, unknown>> = Record<string, unknown>> = {
    field: RecordFormCustomFieldBase<Name>;
    value: unknown;
    onChange: (value: unknown) => void;
    onBlur: () => void;
    error: string | undefined;
    disabled: boolean;
    draft: RecordFormDraft<TValues>;
};
export type RecordFormCustomField<Name extends string = string, TValues = FormValues> = RecordFormCustomFieldBase<Name, TValues> & {
    /** Renders this field. Falls back to `RecordForm`'s `renderField` when omitted. */
    renderField?: (props: RecordFormFieldRenderProps<string, Record<string, unknown>>) => ReactNode;
};
/**
 * Money typed as "1,250.50" and kept as whole cents, so it never rounds. Check it
 * with `z.number().int()`. `initialValues` and a number from AI are cents too.
 */
export type RecordFormMoneyField<Name extends string = string, TValues = FormValues> = FieldBase<Name, TValues> & {
    kind: "money";
    type?: "money";
    placeholder?: string;
    /** Defaults to "$". */
    prefix?: string;
};
type RecordFormInputField<Name extends string = string, TValues = FormValues> = FieldBase<Name, TValues> & {
    kind?: undefined;
} & ({
    type: "text" | "email";
    placeholder?: string;
} | {
    type: "number";
    placeholder?: string;
    prefix?: string;
} | {
    type: "textarea";
    placeholder?: string;
    rows?: number;
}
/** A growing text area across all columns. It says that Markdown works. */
 | {
    type: "markdown";
    placeholder?: string;
    rows?: number;
}
/** `markdown` when the schema has `.meta({ markdown: true })`, else `text`. */
 | {
    type?: undefined;
    placeholder?: string;
    rows?: number;
} | ({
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
} & AsyncOptions) | {
    type: "switch";
}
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
});
/** A field inside a row. It cannot hold rows or depend on other fields. */
export type RecordFormRowField<Name extends string = string> = (RecordFormInputField<Name> | RecordFormMoneyField<Name> | RecordFormCustomField<Name>) & {
    when?: undefined;
    after?: undefined;
};
/** Rows someone adds and removes. Check it with `z.array(z.object({ … }))`. */
export type RecordFormRowsField<Name extends string = string, TValues = FormValues> = FieldBase<Name, TValues> & {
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
export type RecordFormField<Name extends string = string, TValues = FormValues> = RecordFormInputField<Name, TValues> | RecordFormMoneyField<Name, TValues> | RecordFormRowsField<Name, TValues> | RecordFormCustomField<Name, TValues>;
/** Messages by field name. One in a row has a path, such as "lines.0.amount". */
export type RecordFormErrors = Readonly<Record<string, string>>;
export type RecordFormResult<Output> = {
    success: true;
    data: Output;
} | {
    success: false;
    errors: RecordFormErrors;
    formError: string | null;
};
export declare const isPlainObject: (value: unknown) => value is Record<string, unknown>;
/** Cycle-safe structural equality for primitives, Dates, arrays and plain objects. */
export declare const areValuesEqual: (a: unknown, b: unknown, seen?: WeakMap<object, WeakSet<object>>) => boolean;
export declare const isFieldVisible: (field: RecordFormField, values: FormValues) => boolean;
/**
 * Gives each field without a `type` one from the schema, also in rows. A `type` that is
 * there stays. Fields that need no change come back as they are.
 */
export declare const resolveFields: <Field extends RecordFormField>(schema: unknown, fields: readonly Field[]) => readonly Field[];
/** Locks the fields that may not change once the record exists. */
export declare const applyFormMode: <Field extends RecordFormField>(fields: readonly Field[], mode: RecordFormMode) => readonly Field[];
/** The rows a draft holds. */
export declare const getRows: (value: unknown) => readonly FormValues[];
/** One row as its controls hold it. It keeps what they do not show, such as an id. */
export declare const createRow: ({ fields }: RecordFormRowsField, values?: FormValues) => FormValues;
export declare function createDraft<TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>>(fields: readonly RecordFormField[], initialValues?: Readonly<Record<string, unknown>>): RecordFormDraft<TValues>;
/** Reads "1,250.50" as 1250.5. Returns undefined when blank, NaN when invalid. */
export declare const parseNumber: (text: string) => number | undefined;
/**
 * Turns the draft into schema input. A blank optional field becomes undefined,
 * so `z.email().optional()` accepts it and `.default()` applies. A blank date or
 * time becomes null when the schema only allows that, and so does a hidden field.
 * Custom fields pass through, except a blank one with `blankAsNull`.
 */
export declare const coerceDraft: (schema: RecordFormSchema, fields: readonly RecordFormField[], draft: Readonly<Record<string, unknown>>) => Record<string, unknown>;
export declare const validateDraft: <Schema extends RecordFormSchema>(schema: Schema, fields: readonly RecordFormField[], draft: Readonly<Record<string, unknown>>) => RecordFormResult<RecordFormOutput<Schema>>;
export {};
