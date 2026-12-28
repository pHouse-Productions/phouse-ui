import { type FacetSelection, type FilterChip, type FilterFacet, type FilterOption } from "../components/filterModel.js";
import type { DateRangeValue } from "../utils/dateOnly.js";
export type UseFilterBarOptions<Row> = {
    facets: readonly FilterFacet<Row>[];
    /** Controls the search text, for example from the URL. */
    search?: string;
    defaultSearch?: string;
    onSearchChange?: (search: string) => void;
    /** Controls the chosen values, for example from the URL. */
    selection?: FacetSelection;
    /** Wins over the `defaultValue` of a facet. */
    defaultSelection?: FacetSelection;
    onSelectionChange?: (selection: FacetSelection) => void;
    /**
     * Text that `matches` searches. Leave it out above a `RecordTable`, which
     * searches its own columns.
     */
    searchText?: (row: Row) => string;
};
/** Search and filters for a list, shared by a `FilterBar` and its table. */
export declare const useFilterBar: <Row = unknown>({ facets, search: controlledSearch, defaultSearch, onSearchChange, selection: controlledSelection, defaultSelection, onSelectionChange, searchText, }: UseFilterBarOptions<Row>) => {
    facets: readonly FilterFacet<Row>[];
    search: string;
    setSearch: (value: string) => void;
    selection: {
        [x: string]: readonly string[];
    };
    isSelected: (key: string, value: string) => boolean;
    /**
     * Replaces a facet's values. `null` clears it. `options` names the values of
     * an async facet, so chips can show them after the next search.
     */
    setFacet: (key: string, value: string | readonly string[] | null, options?: readonly FilterOption[]) => void;
    /** A facet's chosen values with their names. */
    getSelectedOptions: (key: string) => FilterOption[];
    toggleFacetValue: (key: string, value: string) => void;
    /** Whether a `toggle` facet is on. */
    isToggled: (key: string) => boolean;
    /** Turns a `toggle` facet on or off. */
    setToggle: (key: string, isOn: boolean) => void;
    /** The days of a `dateRange` facet. Both ends are null for any date. */
    getDateRange: (key: string) => DateRangeValue;
    setDateRange: (key: string, range: DateRangeValue) => void;
    /** One removable chip per chosen value. */
    chips: FilterChip[];
    removeFilter: (chip: Pick<FilterChip, "facetKey" | "value">) => void;
    /** How many values are chosen. The search and a `defaultValue` do not count. */
    activeCount: number;
    /** A search or a filter is on. */
    isActive: boolean;
    /** Clears the search, and every filter back to its `defaultValue` or to none. */
    clearAll: () => void;
    /**
     * Goes up with every `clearAll`, so a search field that waits before it
     * reports can drop text it has not sent yet.
     */
    clearCount: number;
    /** Checks the facets only. */
    matchesFilters: (row: Row) => boolean;
    /** Checks the facets, and the search when `searchText` is set. */
    matches: (row: Row) => boolean;
    /**
     * Carries the table's sort, columns and refresh to the bar. `FilterBar` and
     * `RecordTable` use it by themselves.
     */
    controls: {
        getSnapshot: () => import("../components/listControls.js").ListControls;
        subscribe: (listener: () => void) => () => undefined;
        publish: (next: import("../components/listControls.js").ListControls) => void;
        withdraw: () => void;
        setTray: (open: (() => void) | null) => void;
        openTray: () => boolean;
    };
    filterRows: (rows: readonly Row[]) => Row[];
};
export type FilterBarState<Row = unknown> = ReturnType<typeof useFilterBar<Row>>;
