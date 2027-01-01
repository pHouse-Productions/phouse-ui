const assignDefined = (target, source) => {
    if (!source)
        return;
    for (const [key, value] of Object.entries(source)) {
        if (value !== undefined)
            target[key] = value;
    }
};
/**
 * Builds a create payload in strict precedence order: `{ ...defaults, ...mapped, ...fixed }`.
 * Locked `fixed` values are always applied last so hidden parent keys can never be
 * overwritten by defaults or user form edits. Keys with `undefined` values in later layers
 * are ignored so explicit defaults are not erased while `null` is preserved. When
 * `allowedKeys` is provided, unknown keys are stripped.
 */
export const buildCreatePayload = ({ defaults, mapped, fixed, allowedKeys, }) => {
    const combined = {};
    assignDefined(combined, defaults);
    assignDefined(combined, mapped);
    assignDefined(combined, fixed);
    if (!allowedKeys)
        return combined;
    const allowed = allowedKeys instanceof Set ? allowedKeys : new Set(allowedKeys);
    const picked = {};
    for (const [key, value] of Object.entries(combined)) {
        if (allowed.has(key))
            picked[key] = value;
    }
    return picked;
};
