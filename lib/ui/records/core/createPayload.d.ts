export type BuildCreatePayloadOptions = {
    /** Base defaults for the record type. */
    defaults?: Record<string, unknown>;
    /** User-entered or mapped form values. */
    mapped?: Record<string, unknown>;
    /** Locked parent-scoped values that must always win over defaults and user edits. */
    fixed?: Record<string, unknown>;
    /** Optional allow-list of schema keys to keep (strips unknown keys when provided). */
    allowedKeys?: readonly string[] | ReadonlySet<string>;
};
/**
 * Builds a create payload in strict precedence order: `{ ...defaults, ...mapped, ...fixed }`.
 * Locked `fixed` values are always applied last so hidden parent keys can never be
 * overwritten by defaults or user form edits. Keys with `undefined` values in later layers
 * are ignored so explicit defaults are not erased while `null` is preserved. When
 * `allowedKeys` is provided, unknown keys are stripped.
 */
export declare const buildCreatePayload: <T extends Record<string, unknown> = Record<string, unknown>>({ defaults, mapped, fixed, allowedKeys, }: BuildCreatePayloadOptions) => T;
