"use client";
const isPlainObject = (value) => {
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
export const createDraft = (fields, initialValues = {}) => {
    const out = {};
    for (const field of fields) {
        const value = initialValues[field.name];
        if (field.kind === "custom")
            out[field.name] = value !== undefined ? value : field.defaultValue;
        else if (field.type === "switch")
            out[field.name] = value === true;
        else
            out[field.name] =
                value === null || value === undefined ? "" : String(value);
    }
    return out;
};
/** Reads "1,250.50" as 1250.5. Returns undefined when blank, NaN when invalid. */
export const parseNumber = (text) => {
    const cleaned = text.trim().replaceAll(",", "");
    return cleaned === "" ? undefined : Number(cleaned);
};
/**
 * Turns the draft into schema input. A blank optional field becomes undefined,
 * so `z.email().optional()` accepts it and `.default()` applies. A blank date or
 * time becomes null when the schema only allows that. Custom fields pass through.
 */
export const coerceDraft = (schema, fields, draft) => Object.fromEntries(fields.map((field) => {
    const value = draft[field.name];
    if (field.kind === "custom")
        return [field.name, value];
    const { name, type } = field;
    if (typeof value !== "string")
        return [name, value];
    if (type === "number")
        return [name, parseNumber(value)];
    if (type === "select")
        return [name, value === "" ? undefined : value];
    if (type === "date" || type === "time")
        return [name, value === "" ? getBlankValue(schema, name) : value];
    const text = type === "textarea" ? value : value.trim();
    const acceptsBlank = acceptsUndefined(schema, name);
    return [name, text.trim() === "" && acceptsBlank ? undefined : text];
}));
const getShape = (schema) => "shape" in schema ? schema.shape : getShape(schema.innerType());
const accepts = (schema, name, value) => getShape(schema)[name]?.safeParse(value).success ?? false;
const acceptsUndefined = (schema, name) => accepts(schema, name, undefined);
const getBlankValue = (schema, name) => !acceptsUndefined(schema, name) && accepts(schema, name, null)
    ? null
    : undefined;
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
    if (field.type === "select")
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
    if (field.type === "number" && issue.code === "invalid_type")
        return Number.isNaN(issue.input) ? "Enter a number" : "Use a whole number";
    if (isFormatIssue(issue) && (issue.format ?? issue.validation) === "email")
        return "Enter an email address like name@example.com";
    return undefined;
};
export const validateDraft = (schema, fields, draft) => {
    const fieldAt = (path) => fields.find(({ name }) => name === path?.[0]);
    const describe = (issue) => {
        const field = fieldAt(issue.path);
        return field && describeIssue(issue, field, draft);
    };
    const result = schema.safeParse(coerceDraft(schema, fields, draft), {
        error: describe,
        errorMap: (issue, { data, defaultError }) => ({
            message: (zod3Default.test(defaultError)
                ? describe({ ...issue, input: data })
                : undefined) ?? defaultError,
        }),
    });
    if (result.success)
        return { success: true, data: result.data };
    const errors = {};
    let formError = null;
    for (const issue of result.error.issues) {
        const field = fieldAt(issue.path);
        if (!field)
            formError ??= issue.message;
        // The first problem per field is the one to fix first.
        else
            errors[field.name] ??= issue.message;
    }
    return { success: false, errors, formError };
};
