import type { ReactNode } from "react";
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
    };
};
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
export type RecordFormOutput<Schema extends RecordFormSchema> = Schema["_output"];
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
export type RecordFormDraftValue<TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>> = [keyof TValues & string] extends [never] ? string | boolean : string | boolean | TValues[keyof TValues & string];
/** What controls hold while someone edits. Defaults to `Record<string, string | boolean>`; pass `TValues` for richer custom field values. */
export type RecordFormDraft<TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>> = Readonly<Record<string, RecordFormDraftValue<TValues>>>;
type RecordFormCustomFieldBase<Name extends string = string> = FieldBase<Name> & {
    kind: "custom";
    type?: "custom";
    /** Initial value used when `initialValues[name]` is undefined. */
    defaultValue?: unknown;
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
export type RecordFormCustomField<Name extends string = string> = RecordFormCustomFieldBase<Name> & {
    /** Renders this field. Falls back to `RecordForm`'s `renderField` when omitted. */
    renderField?: (props: RecordFormFieldRenderProps<string, Record<string, unknown>>) => ReactNode;
};
export type RecordFormField<Name extends string = string> = (FieldBase<Name> & {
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
} | {
    type: "select";
    options: readonly SelectOption[];
    placeholder?: string;
    searchable?: boolean;
} | {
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
})) | RecordFormCustomField<Name>;
export type RecordFormErrors = Readonly<Record<string, string>>;
export type RecordFormResult<Output> = {
    success: true;
    data: Output;
} | {
    success: false;
    errors: RecordFormErrors;
    formError: string | null;
};
/** Cycle-safe structural equality for primitives, Dates, arrays and plain objects. */
export declare const areValuesEqual: (a: unknown, b: unknown, seen?: WeakMap<object, WeakSet<object>>) => boolean;
export declare function createDraft<TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>>(fields: readonly RecordFormField[], initialValues?: Readonly<Record<string, unknown>>): RecordFormDraft<TValues>;
/** Reads "1,250.50" as 1250.5. Returns undefined when blank, NaN when invalid. */
export declare const parseNumber: (text: string) => number | undefined;
/**
 * Turns the draft into schema input. A blank optional field becomes undefined,
 * so `z.email().optional()` accepts it and `.default()` applies. A blank date or
 * time becomes null when the schema only allows that. Custom fields pass through.
 */
export declare const coerceDraft: (schema: RecordFormSchema, fields: readonly RecordFormField[], draft: Readonly<Record<string, unknown>>) => Record<string, unknown>;
export declare const validateDraft: <Schema extends RecordFormSchema>(schema: Schema, fields: readonly RecordFormField[], draft: Readonly<Record<string, unknown>>) => RecordFormResult<RecordFormOutput<Schema>>;
export {};
