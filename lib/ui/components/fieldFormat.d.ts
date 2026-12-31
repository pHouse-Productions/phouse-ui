/**
 * The parts of a Zod schema that lead to what it wraps, in either version. All are
 * optional, because each kind of schema has its own.
 */
export type SchemaLayer = {
    /** What an array holds. */
    element?: object;
    shape?: Readonly<Record<string, unknown>>;
    /** Both ends of a pipe in Zod 4, which `.transform()` also makes. */
    in?: unknown;
    out?: unknown;
    /** Zod 4 only. */
    meta?: () => Readonly<Record<string, unknown>> | undefined;
    innerType?: () => SchemaLayer;
    unwrap?: () => SchemaLayer;
    removeDefault?: () => SchemaLayer;
};
/** What `.optional()`, `.default()`, `.refine()` and the like were called on. */
export declare const unwrapSchema: (schema: SchemaLayer) => SchemaLayer | undefined;
/** The schema of one item of a field that holds a list. */
export declare const getItemSchema: (schema: unknown, name: string) => unknown;
/**
 * Whether a field of an object schema has `.meta({ markdown: true })`. It looks through
 * `.default()`, `.optional()`, `.nullable()`, `.transform()` and other wrappers, which
 * hide the note from Zod's own `.meta()`. The outermost `markdown` note wins, and in a
 * pipe that is the end it leads to. Always false in Zod 3, which has no `.meta()`.
 */
export declare const isMarkdownField: (schema: unknown, name: string) => boolean;
