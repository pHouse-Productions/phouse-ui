"use client";
import { getItemSchema, isMarkdownField, unwrapSchema, } from "./fieldFormat.js";
import { formatCents, parseCents } from "./money.js";
export const isPlainObject = (value) => {
    if (typeof value !== "object" || value === null)
        return false;
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
};
/** Cycle-safe structural equality for primitives, Dates, arrays and plain objects. */
export const areValuesEqual = (a, b, seen = new WeakMap()) => {
    if (Object.is(a, b))
        return true;
    if (a instanceof Date && b instanceof Date)
        return Object.is(a.getTime(), b.getTime());
    if (typeof a !== "object" ||
        a === null ||
        typeof b !== "object" ||
        b === null)
        return false;
    let seenForA = seen.get(a);
    if (seenForA?.has(b))
        return true;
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
    if (!isPlainObject(a) || !isPlainObject(b))
        return false;
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length)
        return false;
    return keysA.every((key) => Object.hasOwn(b, key) && areValuesEqual(a[key], b[key], seen));
};
export const isFieldVisible = (field, values) => field.when?.(values) ?? true;
const resolveField = (schema, field) => {
    if (field.kind === "rows") {
        const inner = resolveFields(getItemSchema(schema, field.name), field.fields);
        return inner === field.fields ? field : { ...field, fields: inner };
    }
    if (field.kind !== undefined)
        return field;
    const type = field.type ?? (isMarkdownField(schema, field.name) ? "markdown" : "text");
    const fullWidth = field.fullWidth ?? (type === "markdown" || undefined);
    return type === field.type && fullWidth === field.fullWidth
        ? field
        : { ...field, type, fullWidth };
};
/**
 * Gives each field without a `type` one from the schema, also in rows. A `type` that is
 * there stays. Fields that need no change come back as they are.
 */
export const resolveFields = (schema, fields) => {
    const resolved = fields.map((field) => resolveField(schema, field));
    return resolved.some((field, index) => field !== fields[index])
        ? resolved
        : fields;
};
/** Locks the fields that may not change once the record exists. */
export const applyFormMode = (fields, mode) => mode === "create"
    ? fields
    : fields.map((field) => ({
        ...field,
        ...(field.kind === "rows" && {
            fields: applyFormMode(field.fields, mode),
        }),
        ...(field.disabledOnEdit && { disabled: true }),
    }));
/** The rows a draft holds. */
export const getRows = (value) => Array.isArray(value) ? value.filter(isPlainObject) : [];
/** One row as its controls hold it. It keeps what they do not show, such as an id. */
export const createRow = ({ fields }, values = {}) => ({
    ...values,
    ...createDraft(fields, values),
});
export function createDraft(fields, initialValues = {}) {
    const out = {};
    for (const field of fields) {
        const value = initialValues[field.name];
        if (field.kind === "custom")
            out[field.name] = value !== undefined ? value : field.defaultValue;
        else if (field.kind === "rows")
            out[field.name] = Array.isArray(value)
                ? getRows(value).map((row) => createRow(field, row))
                : Array.from({ length: field.minRows ?? 0 }, () => createRow(field, field.newRow));
        else if (field.kind === "money" && typeof value === "number")
            out[field.name] = formatCents(value);
        else if (field.type === "switch")
            out[field.name] = value === true;
        else
            out[field.name] =
                value === null || value === undefined ? "" : String(value);
    }
    return out;
}
/** Reads "1,250.50" as 1250.5. Returns undefined when blank, NaN when invalid. */
export const parseNumber = (text) => {
    const cleaned = text.trim().replaceAll(",", "");
    return cleaned === "" ? undefined : Number(cleaned);
};
/**
 * Turns the draft into schema input. A blank optional field becomes undefined,
 * so `z.email().optional()` accepts it and `.default()` applies. A blank date or
 * time becomes null when the schema only allows that, and so does a hidden field.
 * Custom fields pass through, except a blank one with `blankAsNull`.
 */
export const coerceDraft = (schema, fields, draft) => coerceFields(getShape(schema), resolveFields(schema, fields), draft);
const coerceFields = (shape, fields, draft) => Object.fromEntries(fields.map((field) => {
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
    if (typeof value !== "string")
        return [name, value];
    if (field.kind === "money")
        return [name, parseCents(value) ?? getBlankValue(shape, name)];
    const { type } = field;
    if (type === "number")
        return [name, parseNumber(value)];
    if (type === "select")
        return [name, value === "" ? undefined : value];
    if (type === "date" || type === "time" || type === "combobox")
        return [name, value === "" ? getBlankValue(shape, name) : value];
    const text = type === "textarea" || type === "markdown" ? value : value.trim();
    const acceptsBlank = accepts(shape, name, undefined);
    return [name, text.trim() === "" && acceptsBlank ? undefined : text];
}));
const getShape = (schema, seen = new WeakSet()) => {
    if (typeof schema !== "object" || schema === null || seen.has(schema))
        return undefined;
    seen.add(schema);
    const layer = schema;
    if (layer.shape)
        return layer.shape;
    if (typeof layer.innerType === "function")
        return getShape(layer.innerType(), seen);
    if (layer.in) {
        const inShape = getShape(layer.in, seen);
        if (inShape)
            return inShape;
    }
    if (layer.out) {
        const outShape = getShape(layer.out, seen);
        if (outShape)
            return outShape;
    }
    if (layer._def?.schema)
        return getShape(layer._def.schema, seen);
    if (layer._def?.in) {
        const inShape = getShape(layer._def.in, seen);
        if (inShape)
            return inShape;
    }
    if (layer._def?.out)
        return getShape(layer._def.out, seen);
    return undefined;
};
/** The fields of one row, looking through `.optional()`, `.default()` and `.refine()`. */
const getRowShape = (schema) => {
    let current = schema;
    // `z.lazy()` can lead back to itself.
    const seen = new WeakSet();
    while (current && !current.element) {
        if (seen.has(current))
            return undefined;
        seen.add(current);
        current = unwrapSchema(current);
    }
    const row = current?.element;
    return row ? getShape(row) : undefined;
};
const accepts = (shape, name, value) => shape?.[name]?.safeParse(value).success ?? false;
/** `z.coerce.string()` also takes null, but only to turn it into the text "null". */
const allowsNull = (shape, name) => {
    const result = shape?.[name]?.safeParse(null);
    return result?.success === true && result.data !== "null";
};
const getBlankValue = (shape, name) => !accepts(shape, name, undefined) && accepts(shape, name, null)
    ? null
    : undefined;
/** The same schema and checks, but these fields may be missing. */
const withoutRequired = (schema, names) => {
    const customRelax = schema.__phouseRelax;
    if (typeof customRelax === "function") {
        return customRelax((inner) => withoutRequired(inner, names));
    }
    if (!("shape" in schema)) {
        if ("innerType" in schema && typeof schema.innerType === "function") {
            const refined = schema;
            if (refined._def &&
                typeof refined.constructor === "function" &&
                refined.constructor !== Object) {
                return new refined.constructor({
                    ...refined._def,
                    schema: withoutRequired(schema.innerType(), names),
                });
            }
            return withoutRequired(schema.innerType(), names);
        }
        // Zod 4 pipes (e.g. `.transform()` or `z.preprocess()`): relax whichever side holds the object shape.
        const pipe = schema;
        if (pipe.in && getShape(pipe.in)) {
            const relaxedIn = withoutRequired(pipe.in, names);
            return {
                _input: schema._input,
                _output: schema._output,
                shape: getShape(relaxedIn) ?? {},
                safeParse: (value, params) => {
                    const parsedIn = relaxedIn.safeParse(value, params);
                    if (!parsedIn.success)
                        return parsedIn;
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
                    const parsedIn = pipe.in.safeParse(value, params);
                    if (!parsedIn.success)
                        return parsedIn;
                    return relaxedOut.safeParse(parsedIn.data, params);
                },
            };
        }
        return schema;
    }
    const object = schema;
    const optional = Object.fromEntries(names.flatMap((name) => {
        const field = object.shape[name];
        return field ? [[name, field.optional()]] : [];
    }));
    return object.safeExtend?.(optional) ?? object.extend(optional);
};
/** `invalid_format` in Zod 4, `invalid_string` in Zod 3. */
const isFormatIssue = ({ code }) => code === "invalid_format" || code === "invalid_string";
/**
 * Zod 3 cannot say whether a message came from the schema, so this knows its own
 * English ones. Anything else was written by the app and has to stay.
 */
const zod3Default = /^(Required|Invalid( [a-z\d]+)?|Invalid enum value\. .+|Expected .+, received .+|(String|Number|Date) must .+)$/;
/**
 * Plain wording for failures the schema gives no message for. A message set in
 * the schema wins over this one.
 */
const describeIssue = (issue, field, draft) => {
    const label = field.label.toLowerCase();
    const value = draft[field.name];
    if (field.kind === "custom") {
        const empty = value === undefined ||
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
    if (isBlank)
        return `Enter ${label}`;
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
export const validateDraft = (schema, fields, draft) => {
    /** The field a problem belongs to, which may be inside a row. */
    const locate = ([name, index, inner] = []) => {
        const field = fields.find((item) => item.name === name);
        if (!field || !isFieldVisible(field, draft))
            return undefined;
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
    const describe = (issue) => {
        const found = locate(issue.path);
        return found?.field && describeIssue(issue, found.field, found.values);
    };
    const isDefaultMessage = (issue, message) => zod3Default.test(message) ||
        (message.startsWith("Array must ") &&
            locate(issue.path)?.field?.kind === "rows");
    const input = coerceDraft(schema, fields, draft);
    const shape = getShape(schema);
    // Nobody can fill in a field that is not there.
    const hidden = fields
        .filter((field) => !isFieldVisible(field, draft) &&
        !accepts(shape, field.name, input[field.name]))
        .map(({ name }) => name);
    const checked = hidden.length > 0 ? withoutRequired(schema, hidden) : schema;
    const result = checked.safeParse(input, {
        error: describe,
        errorMap: (issue, { data, defaultError }) => ({
            message: (isDefaultMessage(issue, defaultError)
                ? describe({ ...issue, input: data })
                : undefined) ?? defaultError,
        }),
    });
    if (result.success)
        return { success: true, data: result.data };
    const errors = {};
    let formError = null;
    for (const issue of result.error.issues) {
        const found = locate(issue.path);
        if (!found)
            formError ??= issue.message;
        // The first problem per field is the one to fix first.
        else
            errors[found.key] ??= issue.message;
    }
    return { success: false, errors, formError };
};
