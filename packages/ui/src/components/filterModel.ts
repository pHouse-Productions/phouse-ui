import {
  anyDate,
  decodeDateRange,
  encodeDateRange,
  formatDateRange,
  isInDateRange,
  type DateRangePreset,
  type DateRangeValue,
} from "../utils/dateOnly";
import type { SearchFn } from "../hooks/useLatestSearch";
import type { IconComponent } from "./icon";
import type { SelectOption } from "./selectOptions";

/** One choice. Only `value` and `label` are required. */
export type FilterOption = SelectOption;

type FacetBase = {
  key: string;
  label: string;
  /** Shown before the label, and alone when the toolbar is narrow. */
  icon?: IconComponent;
  /**
   * Keeps this filter beside the phone's filter button instead of behind it. For the one
   * that people change all the time.
   */
  pinned?: boolean;
};

/** A list of choices, such as status or site. */
export type OptionFacet<Row = unknown> = FacetBase & {
  kind?: undefined;
  type?: "options";
  options: readonly FilterOption[];
  /** Several choices at once. A row then needs to match any of them. */
  multiple?: boolean;
  /**
   * The normal choice of a single-choice filter, such as "Active". The filter starts on
   * it and clears back to it, and while there it does not count as active. Give people
   * who want everything an option for it, whose value every row holds. With `multiple` it
   * does nothing.
   */
  defaultValue?: string;
  /**
   * A field to search the options. By default a list with more than 7 has one.
   * Pills never do.
   */
  searchable?: boolean;
  /** Adds "Select all", for a short list with `multiple`. */
  selectAll?: boolean;
  /** What a row holds. A list, such as tags, matches on any entry. */
  value: (row: Row) => string | readonly string[];
};

/** How a list of choices comes from your server. */
export type AsyncOptionSource = {
  /** The matches to show now. With `searchFn` they come from the search. */
  options?: readonly FilterOption[];
  /**
   * Names for chosen values that `options` may not have, such as those from a
   * link. Anything chosen here is remembered by itself.
   */
  selectedOptions?: readonly FilterOption[];
  /** Your own search: fetch, then pass new `options`. */
  onSearchChange?: (query: string) => void;
  /** Lets the filter search. It cancels old requests and drops late answers. */
  searchFn?: SearchFn<FilterOption>;
  /** Wait after the last key. Defaults to 250 with `searchFn`, else to 0. */
  searchDebounceMs?: number;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  /** Runs when the list opens and closes, to load it only when needed. */
  onOpenChange?: (isOpen: boolean) => void;
};

/** Choices that your server searches, such as clients or people. */
export type AsyncOptionFacet<Row = unknown> = FacetBase &
  AsyncOptionSource & {
    kind?: undefined;
    type: "async";
    /** Several choices at once. A row then needs to match any of them. */
    multiple?: boolean;
    /**
     * The normal choice of a single-choice filter, such as "Active". The filter starts on
     * it and clears back to it, and while there it does not count as active. Give people
     * who want everything an option for it, whose value every row holds. With `multiple` it
     * does nothing.
     */
    defaultValue?: string;
    /** What a row holds. A server table never calls it. */
    value: (row: Row) => string | readonly string[];
  };

/** A range of days, such as when a job is due. */
export type DateRangeFacet<Row = unknown> = FacetBase & {
  kind?: undefined;
  type: "dateRange";
  /** The row's day as `YYYY-MM-DD`. A row without one never matches a range. */
  value: (row: Row) => string | null;
  /** Quick ranges. Defaults to `dateRangePresets`. */
  presets?: readonly DateRangePreset[];
  /** Your server's date. Defaults to today on this device. */
  today?: string;
  min?: string;
  max?: string;
};

/** On or off, such as "Overdue only". One press turns it on. */
export type ToggleFacet<Row = unknown> = FacetBase & {
  kind: "toggle";
  type?: undefined;
  /** Whether a row shows while the filter is on. A server table never calls it. */
  value: (row: Row) => boolean;
};

/** One thing people can filter by. */
export type FilterFacet<Row = unknown> =
  | OptionFacet<Row>
  | AsyncOptionFacet<Row>
  | DateRangeFacet<Row>
  | ToggleFacet<Row>;

/** The one value of a toggle that is on. A toggle that is off has none. */
export const toggleOnValue = "true";

/** Options by value, per facet key, for names that a list no longer shows. */
export type KnownOptions = Readonly<
  Record<string, readonly FilterOption[] | undefined>
>;

/**
 * Chosen values per facet key. A missing or empty list means "any". A date range
 * is one value, such as "2026-03-01..2026-03-31". Read it with `getFacetRange`. A toggle
 * that is on has the value "true".
 */
export type FacetSelection = Readonly<Record<string, readonly string[]>>;

export type FilterChip = {
  id: string;
  facetKey: string;
  value: string;
  /** Such as "Status: On hold", or only "Overdue" for a toggle. */
  label: string;
};

export const setFacetValues = (
  selection: FacetSelection,
  key: string,
  values: readonly string[],
): FacetSelection => {
  const { [key]: _previous, ...others } = selection;
  return values.length === 0 ? others : { ...others, [key]: [...values] };
};

/** The chosen days of a `dateRange` facet. */
export const getFacetRange = (
  selection: FacetSelection,
  key: string,
): DateRangeValue => decodeDateRange(selection[key]?.[0]);

export const setFacetRange = (
  selection: FacetSelection,
  key: string,
  range: DateRangeValue,
): FacetSelection =>
  setFacetValues(selection, key, [encodeDateRange(range)].filter(Boolean));

/** Adds or removes a value. A single-choice facet swaps to the new value. */
export const toggleFacet = (
  selection: FacetSelection,
  facet: Pick<OptionFacet, "key" | "multiple">,
  value: string,
): FacetSelection => {
  const current = selection[facet.key] ?? [];
  const next = current.includes(value)
    ? current.filter((item) => item !== value)
    : facet.multiple
      ? [...current, value]
      : [value];
  return setFacetValues(selection, facet.key, next);
};

/** The value a filter clears back to, as a list. Most filters clear to nothing. */
export const getDefaultValues = <Row>(
  facet: FilterFacet<Row> | undefined,
): readonly string[] =>
  !facet ||
  facet.kind === "toggle" ||
  facet.type === "dateRange" ||
  facet.multiple ||
  facet.defaultValue === undefined
    ? []
    : [facet.defaultValue];

/** What every filter is at before anyone changes one, and after "Clear all". */
export const getDefaultSelection = <Row>(
  facets: readonly FilterFacet<Row>[],
): FacetSelection =>
  Object.fromEntries(
    facets
      .map((facet) => [facet.key, getDefaultValues(facet)] as const)
      .filter(([, values]) => values.length > 0),
  );

/** The filter is on its `defaultValue`, so it does not count as active. */
export const isAtDefault = <Row>(
  facet: FilterFacet<Row>,
  selection: FacetSelection,
): boolean => {
  const [normal] = getDefaultValues(facet);
  const values = selection[facet.key] ?? [];
  return normal !== undefined && values.length === 1 && values[0] === normal;
};

/**
 * Removable chips in the order the facets and options are listed. `known` names
 * the values that an async facet does not list now. A facet at its `defaultValue` has
 * none.
 */
export const getFilterChips = <Row>(
  facets: readonly FilterFacet<Row>[],
  selection: FacetSelection,
  known: KnownOptions = {},
): FilterChip[] =>
  facets.flatMap((facet) => {
    const { key, label } = facet;
    if (isAtDefault(facet, selection)) return [];
    const chosen = getChosenOptions(facet, selection, known);
    return chosen.map((option) => ({
      id: `${key}:${option.value}`,
      facetKey: key,
      value: option.value,
      label: facet.kind === "toggle" ? label : `${label}: ${option.label}`,
    }));
  });

/** The chosen values of one facet with their names. */
export const getChosenOptions = <Row>(
  facet: FilterFacet<Row>,
  selection: FacetSelection,
  known: KnownOptions = {},
): FilterOption[] => {
  const values = selection[facet.key] ?? [];
  if (facet.kind === "toggle")
    return values.includes(toggleOnValue)
      ? [{ value: toggleOnValue, label: facet.label }]
      : [];
  if (facet.type === "async") {
    const named = [
      ...(facet.options ?? []),
      ...(facet.selectedOptions ?? []),
      ...(known[facet.key] ?? []),
    ];
    return values.map(
      (value) =>
        named.find((option) => option.value === value) ?? {
          value,
          label: value,
        },
    );
  }
  if (facet.type !== "dateRange")
    return facet.options.filter(({ value }) => values.includes(value));
  const [value] = values;
  const range = decodeDateRange(value);
  return value === undefined || range === anyDate
    ? []
    : [{ value, label: formatDateRange(range) }];
};

/** Every facet must match. Within a facet, any chosen value will do. */
export const matchesFacets = <Row>(
  row: Row,
  facets: readonly FilterFacet<Row>[],
  selection: FacetSelection,
): boolean =>
  facets.every((facet) => {
    const wanted = selection[facet.key] ?? [];
    if (wanted.length === 0) return true;
    if (facet.kind === "toggle")
      return !wanted.includes(toggleOnValue) || facet.value(row);
    if (facet.type === "dateRange") {
      const range = getFacetRange(selection, facet.key);
      const date = facet.value(row);
      return range === anyDate || (date !== null && isInDateRange(date, range));
    }
    const held = facet.value(row);
    return typeof held === "string"
      ? wanted.includes(held)
      : held.some((item) => wanted.includes(item));
  });

/** Every word of the query must appear somewhere in the text. */
export const matchesSearch = (text: string, query: string): boolean => {
  const haystack = text.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
};
