import { useEffect, useRef, useState } from "react";
import {
  useControllableState,
  useControllableUpdates,
} from "../platform/useControllableState";
import type { FilterBarState } from "./useFilterBar";
import {
  cycleSort,
  filterRows,
  queryRows,
  searchRows,
  toggleSort as nextSort,
  type FilterSelection,
  type QueryColumn,
  type RecordFilter,
  type SortState,
} from "../components/recordQuery";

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
  filterState?: Pick<
    FilterBarState<Row>,
    "search" | "setSearch" | "matches" | "isActive" | "clearAll"
  > &
    Partial<Pick<FilterBarState<Row>, "controls">>;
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
export const useRecordTable = <Row>({
  rows: allRows,
  columns,
  mode = "client",
  filters = [],
  predicate,
  search: controlledSearch,
  initialSearch = "",
  onSearchChange,
  sort: controlledSort,
  initialSort,
  onSortChange,
  allowSortReset = false,
  filterValues,
  initialSelection = {},
  onFiltersChange,
  isFiltered = false,
  onResetFilters,
  filterState,
  pageSize,
  totalCount,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
}: UseRecordTableOptions<Row>) => {
  const isServer = mode === "server";
  const [ownSearch, setOwnSearch] = useControllableState(
    controlledSearch,
    initialSearch,
    onSearchChange,
  );
  const search = filterState?.search ?? ownSearch;
  const setSearch = filterState?.setSearch ?? setOwnSearch;
  const [selection, setSelection] = useControllableUpdates(
    filterValues,
    initialSelection,
    onFiltersChange,
  );
  const [sort, setSort] = useControllableUpdates<SortState | null>(
    controlledSort,
    initialSort ?? null,
    onSortChange,
  );
  const [limit, setLimit] = useState(pageSize ?? Infinity);

  const candidates = isServer
    ? [...allRows]
    : allRows.filter(
        (row) =>
          (predicate?.(row) ?? true) && (filterState?.matches(row) ?? true),
      );
  const rows = isServer
    ? candidates
    : queryRows(candidates, { columns, filters, search, selection, sort });
  const visibleRows = isServer ? rows : rows.slice(0, limit);
  const remainingCount = isServer
    ? Math.max(0, (totalCount ?? rows.length) - rows.length)
    : rows.length - visibleRows.length;
  const nextPageSize = isServer
    ? 0
    : Math.min(remainingCount, pageSize ?? remainingCount);

  // Two quick taps can both land before `loadingMore` turns true.
  const requested = useRef(false);
  useEffect(() => {
    requested.current = false;
  });
  const loadMore = () => {
    if (!isServer) return setLimit(limit + (pageSize ?? remainingCount));
    if (!hasMore || loadingMore || requested.current) return;
    requested.current = true;
    onLoadMore?.();
  };

  return {
    mode,
    search,
    setSearch,
    sort,
    setSort,
    /**
     * Starts a column ascending, then flips its direction. With `allowSortReset`, the
     * third time ends the sort.
     */
    toggleSort: (key: string) =>
      setSort((current) =>
        allowSortReset ? cycleSort(current, key) : nextSort(current, key),
      ),
    /** The chosen option per filter key. */
    selection,
    /** `null` shows every option again. */
    setFilter: (key: string, value: string | null) =>
      setSelection((current) => ({ ...current, [key]: value })),
    /**
     * A filter's options with counts under the search and other filters. In
     * server mode the counts only cover the loaded rows.
     */
    getFilterOptions: (filter: RecordFilter<Row>) => {
      const others = filterRows(
        searchRows(candidates, columns, search),
        filters,
        { ...selection, [filter.key]: null },
      );
      return filter.options.map((option) => ({
        ...option,
        count: others.filter((row) => filter.value(row) === option.value)
          .length,
      }));
    },
    /** Every matching row, sorted. In server mode, the loaded ones. */
    rows,
    /** The loaded part of `rows`. */
    visibleRows,
    /** Every record. In server mode, your `totalCount` or else the loaded rows. */
    totalCount: isServer ? (totalCount ?? rows.length) : allRows.length,
    filteredCount: rows.length,
    remainingCount,
    /** How many rows `loadMore` adds. Always 0 in server mode. */
    nextPageSize,
    hasMore: isServer ? hasMore : remainingCount > 0,
    /** Asks for the next page once, until it arrives or fails. */
    loadMore,
    /** A search or filter is on. */
    isFiltered:
      isFiltered ||
      search.trim() !== "" ||
      filterState?.isActive === true ||
      filters.some((filter) => selection[filter.key] != null),
    /** Clears the search and every filter. The sort stays. */
    resetFilters: () => {
      setOwnSearch("");
      setSelection({});
      onResetFilters?.();
      // Last, because it knows which filters go back to a `defaultValue`.
      filterState?.clearAll();
    },
  };
};
