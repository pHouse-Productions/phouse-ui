import type { FilterBarState } from "./useFilterBar.js";
import { type FilterSelection, type QueryColumn, type RecordFilter, type SortState } from "../components/recordQuery.js";
/** Who searches, sorts and filters: this hook, or your server. */
export type RecordTableMode = "client" | "server";
export type UseRecordTableOptions<Row> = {
    /** In server mode, the rows loaded so far, in the server's order. */
    rows: readonly Row[];
    /** What search and sort read. `RecordColumn` works too. */
    columns: readonly QueryColumn<Row>[];
    /**
     * `client` (default) works on `rows` in memory. `server` shows `rows` as they
     * are and only reports what a person asks for.
     */
    mode?: RecordTableMode;
    filters?: readonly RecordFilter<Row>[];
    /** An extra rule of your own. `resetFilters` leaves it alone. Client mode only. */
    predicate?: (row: Row) => boolean;
    /** Controls the search text. */
    search?: string;
    initialSearch?: string;
    onSearchChange?: (search: string) => void;
    /** Controls the sort. */
    sort?: SortState | null;
    initialSort?: SortState;
    onSortChange?: (sort: SortState | null) => void;
    /**
     * A third press on a column ends its sort. `sort` is then null, and the rows go back to
     * the order of `rows`, or your server's own.
     */
    allowSortReset?: boolean;
    /** Controls the chosen option of each filter. */
    filterValues?: FilterSelection;
    initialSelection?: FilterSelection;
    onFiltersChange?: (filterValues: FilterSelection) => void;
    /** Says that filters of your own are on, which the hook cannot see. */
    isFiltered?: boolean;
    /** Clears those filters. `resetFilters` calls it. */
    onResetFilters?: () => void;
    /**
     * Search and filters from `useFilterBar`, shared with a `FilterBar`. They
     * replace the table's own search, and `resetFilters` clears them.
     */
    filterState?: Pick<FilterBarState<Row>, "search" | "setSearch" | "matches" | "isActive" | "clearAll"> & Partial<Pick<FilterBarState<Row>, "controls">>;
    /**
     * Shows this many rows at first. `loadMore` adds as many again. Client mode
     * only.
     */
    pageSize?: number;
    /** Matching records on the server. Leave it out when the server cannot say. */
    totalCount?: number;
    /** The server has another page. */
    hasMore?: boolean;
    /** The next page is on its way. `loadMore` does nothing meanwhile. */
    loadingMore?: boolean;
    onLoadMore?: () => void;
};
/** Search, filter, sort and paging for a list of records. */
export declare const useRecordTable: <Row>({ rows: allRows, columns, mode, filters, predicate, search: controlledSearch, initialSearch, onSearchChange, sort: controlledSort, initialSort, onSortChange, allowSortReset, filterValues, initialSelection, onFiltersChange, isFiltered, onResetFilters, filterState, pageSize, totalCount, hasMore, loadingMore, onLoadMore, }: UseRecordTableOptions<Row>) => {
    mode: RecordTableMode;
    search: string;
    setSearch: (value: string) => void;
    sort: SortState | null;
    setSort: (change: import("react").SetStateAction<SortState | null>) => void;
    /**
     * Starts a column ascending, then flips its direction. With `allowSortReset`, the
     * third time ends the sort.
     */
    toggleSort: (key: string) => void;
    /** The chosen option per filter key. */
    selection: Readonly<Record<string, string | null>>;
    /** `null` shows every option again. */
    setFilter: (key: string, value: string | null) => void;
    /**
     * A filter's options with counts under the search and other filters. In
     * server mode the counts only cover the loaded rows.
     */
    getFilterOptions: (filter: RecordFilter<Row>) => {
        count: number;
        value: string;
        label: string;
    }[];
    /** Every matching row, sorted. In server mode, the loaded ones. */
    rows: Row[];
    /** The loaded part of `rows`. */
    visibleRows: Row[];
    /** Every record. In server mode, your `totalCount` or else the loaded rows. */
    totalCount: number;
    filteredCount: number;
    remainingCount: number;
    /** How many rows `loadMore` adds. Always 0 in server mode. */
    nextPageSize: number;
    hasMore: boolean;
    /** Asks for the next page once, until it arrives or fails. */
    loadMore: () => void;
    /** A search or filter is on. */
    isFiltered: boolean;
    /** Clears the search and every filter. The sort stays. */
    resetFilters: () => void;
};
