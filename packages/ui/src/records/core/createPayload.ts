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

const assignDefined = (
  target: Record<string, unknown>,
  source: Record<string, unknown> | undefined,
): void => {
  if (!source) return;
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined) target[key] = value;
  }
};

/**
 * Builds a create payload in strict precedence order: `{ ...defaults, ...mapped, ...fixed }`.
 * Locked `fixed` values are always applied last so hidden parent keys can never be
 * overwritten by defaults or user form edits. Keys with `undefined` values in later layers
 * are ignored so explicit defaults are not erased while `null` is preserved. When
 * `allowedKeys` is provided, unknown keys are stripped.
 */
export const buildCreatePayload = <
  T extends Record<string, unknown> = Record<string, unknown>,
>({
  defaults,
  mapped,
  fixed,
  allowedKeys,
}: BuildCreatePayloadOptions): T => {
  const combined: Record<string, unknown> = {};
  assignDefined(combined, defaults);
  assignDefined(combined, mapped);
  assignDefined(combined, fixed);
  if (!allowedKeys) return combined as T;
  const allowed =
    allowedKeys instanceof Set ? allowedKeys : new Set(allowedKeys);
  const picked: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(combined)) {
    if (allowed.has(key)) picked[key] = value;
  }
  return picked as T;
};
