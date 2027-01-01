export type SearchParams = Record<string, string | undefined>;
/**
 * Removes route and relationship scoping keys (`id`, `rel`, `via`, plus any extra
 * keys) from URL search parameters so list query state stays clean.
 */
export declare const stripScopedParams: (params: SearchParams, extraScopedKeys?: readonly string[]) => SearchParams;
/** Serializes defined, non-empty search parameters to a `?key=value` query string (or `""`). */
export declare const formatQueryParams: (params: SearchParams) => string;
