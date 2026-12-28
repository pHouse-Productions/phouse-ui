"use client";
import { useEffect, useRef, useState } from "react";
import { useControllableState, useControllableUpdates, } from "../platform/useControllableState.js";
import { cycleSort, filterRows, queryRows, searchRows, toggleSort as nextSort, } from "../components/recordQuery.js";
/** Search, filter, sort and paging for a list of records. */
export const useRecordTable = ({ rows: allRows, columns, mode = "client", filters = [], predicate, search: controlledSearch, initialSearch = "", onSearchChange, sort: controlledSort, initialSort, onSortChange, allowSortReset = false, filterValues, initialSelection = {}, onFiltersChange, isFiltered = false, onResetFilters, filterState, pageSize, totalCount, hasMore = false, loadingMore = false, onLoadMore, }) => {
    const isServer = mode === "server";
    const [ownSearch, setOwnSearch] = useControllableState(controlledSearch, initialSearch, onSearchChange);
    const search = filterState?.search ?? ownSearch;
    const setSearch = filterState?.setSearch ?? setOwnSearch;
    const [selection, setSelection] = useControllableUpdates(filterValues, initialSelection, onFiltersChange);
    const [sort, setSort] = useControllableUpdates(controlledSort, initialSort ?? null, onSortChange);
    const [limit, setLimit] = useState(pageSize ?? Infinity);
    const candidates = isServer
        ? [...allRows]
        : allRows.filter((row) => (predicate?.(row) ?? true) && (filterState?.matches(row) ?? true));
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
        if (!isServer)
            return setLimit(limit + (pageSize ?? remainingCount));
        if (!hasMore || loadingMore || requested.current)
            return;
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
        toggleSort: (key) => setSort((current) => allowSortReset ? cycleSort(current, key) : nextSort(current, key)),
        /** The chosen option per filter key. */
        selection,
        /** `null` shows every option again. */
        setFilter: (key, value) => setSelection((current) => ({ ...current, [key]: value })),
        /**
         * A filter's options with counts under the search and other filters. In
         * server mode the counts only cover the loaded rows.
         */
        getFilterOptions: (filter) => {
            const others = filterRows(searchRows(candidates, columns, search), filters, { ...selection, [filter.key]: null });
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
        isFiltered: isFiltered ||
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
