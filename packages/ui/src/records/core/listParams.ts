export type SearchParams = Record<string, string | undefined>;

const defaultScopedParamKeys: readonly string[] = ["id", "rel", "via"];

/**
 * Removes route and relationship scoping keys (`id`, `rel`, `via`, plus any extra
 * keys) from URL search parameters so list query state stays clean.
 */
export const stripScopedParams = (
  params: SearchParams,
  extraScopedKeys?: readonly string[],
): SearchParams => {
  const excluded = new Set([
    ...defaultScopedParamKeys,
    ...(extraScopedKeys ?? []),
  ]);
  const clean: SearchParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (!excluded.has(key)) clean[key] = value;
  }
  return clean;
};

/** Serializes defined, non-empty search parameters to a `?key=value` query string (or `""`). */
export const formatQueryParams = (params: SearchParams): string => {
  const entries = Object.entries(params).filter(
    (entry): entry is [string, string] =>
      typeof entry[1] === "string" && entry[1].length > 0,
  );
  if (entries.length === 0) return "";
  return `?${new URLSearchParams(entries).toString()}`;
};
