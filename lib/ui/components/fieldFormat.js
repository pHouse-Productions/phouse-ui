"use client";
/** What `.optional()`, `.default()`, `.refine()` and the like were called on. */
export const unwrapSchema = (schema) => {
    for (const key of ["innerType", "unwrap", "removeDefault"])
        if (typeof schema[key] === "function")
            return schema[key]();
    return undefined;
};
/**
 * Reads a schema, then what it wraps, from the outside in, until `read` finds something.
 * It reads each schema once, because `z.lazy()` can lead back to itself.
 */
const findInLayers = (schema, read, seen = new WeakSet()) => {
    if (typeof schema !== "object" || schema === null || seen.has(schema))
        return undefined;
    seen.add(schema);
    const layer = schema;
    const found = read(layer);
    if (found !== undefined)
        return found;
    // `unwrap()` on an array gives its items, which are other values.
    if (layer.element)
        return undefined;
    return (findInLayers(layer.out, read, seen) ??
        findInLayers(layer.in, read, seen) ??
        findInLayers(unwrapSchema(layer), read, seen));
};
/** Reads one field of an object schema, however either is wrapped. */
const findInField = (schema, name, read) => findInLayers(schema, ({ shape }) => shape && Object.hasOwn(shape, name)
    ? findInLayers(shape[name], read)
    : undefined);
/** The schema of one item of a field that holds a list. */
export const getItemSchema = (schema, name) => findInField(schema, name, ({ element }) => element);
/**
 * Whether a field of an object schema has `.meta({ markdown: true })`. It looks through
 * `.default()`, `.optional()`, `.nullable()`, `.transform()` and other wrappers, which
 * hide the note from Zod's own `.meta()`. The outermost `markdown` note wins, and in a
 * pipe that is the end it leads to. Always false in Zod 3, which has no `.meta()`.
 */
export const isMarkdownField = (schema, name) => findInField(schema, name, (layer) => {
    const markdown = typeof layer.meta === "function" ? layer.meta()?.["markdown"] : undefined;
    return typeof markdown === "boolean" ? markdown : undefined;
}) ?? false;
