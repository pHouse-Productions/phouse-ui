const defaultScopedParamKeys = ["id", "rel", "via"];
/**
 * Removes route and relationship scoping keys (`id`, `rel`, `via`, plus any extra
 * keys) from URL search parameters so list query state stays clean.
 */
export const stripScopedParams = (params, extraScopedKeys) => {
    const excluded = new Set([
        ...defaultScopedParamKeys,
        ...(extraScopedKeys ?? []),
    ]);
    const clean = {};
    for (const [key, value] of Object.entries(params)) {
        if (!excluded.has(key))
            clean[key] = value;
    }
    return clean;
};
/** Serializes defined, non-empty search parameters to a `?key=value` query string (or `""`). */
export const formatQueryParams = (params) => {
    const entries = Object.entries(params).filter((entry) => typeof entry[1] === "string" && entry[1].length > 0);
    if (entries.length === 0)
        return "";
    return `?${new URLSearchParams(entries).toString()}`;
};
