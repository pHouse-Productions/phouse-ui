import type { AsyncOptionFacet, SelectOption } from "../ui/index.js";
import { type OptionSearchOptions } from "./useOptionSearch.js";
export type UseAsyncFilterFacetOptions<Row> = OptionSearchOptions & Pick<AsyncOptionFacet<Row>, "key" | "label" | "icon" | "multiple" | "selectedOptions"> & {
    /**
     * What a row holds. Only a list that filters in memory needs it. Your server
     * filters the rows of a `DataScreen`.
     */
    value?: AsyncOptionFacet<Row>["value"];
    /** The chosen values, such as `list.filters.site`. `loadSelected` needs it. */
    selected?: readonly string[];
    /** Fetches names for chosen values that no search has shown, as from a link. */
    loadSelected?: (request: {
        values: readonly string[];
        signal: AbortSignal;
    }) => Promise<readonly SelectOption[]>;
    onOpenChange?: (isOpen: boolean) => void;
};
/**
 * A filter whose choices your server searches, for `DataScreen`, `FilterBar` or
 * `useFilterBar`. It asks nothing until it opens, cancels old requests, and keeps
 * the names of every choice it has seen.
 */
export declare const useAsyncFilterFacet: <Row = unknown>({ key, label, icon, multiple, value, selected, selectedOptions: given, loadSelected, onOpenChange, ...search }: UseAsyncFilterFacetOptions<Row>) => {
    /** Put it in `facets`. */
    facet: AsyncOptionFacet<Row>;
    /** The TanStack query for the current search. */
    query: import("@tanstack/react-query").UseQueryResult<readonly SelectOption[], Error>;
    /** The text the server was last asked for. */
    search: string;
};
