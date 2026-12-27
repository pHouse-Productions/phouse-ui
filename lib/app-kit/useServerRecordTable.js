"use client";
import { useControllableState, useControllableUpdates, } from "../ui/index.js";
import { hashKey, useInfiniteQuery, } from "@tanstack/react-query";
import { useState } from "react";
import { useDebouncedValue } from "./useDebouncedValue.js";
const getNextPage = (last, pages, { page }) => {
    const next = { cursor: last.nextCursor ?? null, page: page + 1 };
    if (last.hasMore !== undefined)
        return last.hasMore ? next : null;
    if (last.nextCursor !== undefined)
        return last.nextCursor ? next : null;
    // Only a count to go by. An empty page also means the end.
    const loaded = pages.reduce((sum, { rows }) => sum + rows.length, 0);
    return last.rows.length > 0 && loaded < (last.totalCount ?? 0) ? next : null;
};
/** A row that moved between two requests can arrive twice. Keeps the first. */
const collectRows = (data, getRowId) => {
    const byId = new Map();
    for (const row of data?.pages.flatMap(({ rows }) => rows) ?? []) {
        const id = getRowId(row);
        if (!byId.has(id))
            byId.set(id, row);
    }
    return [...byId.values()];
};
/**
 * Loads a list page by page and gives a `RecordTable` everything it needs.
 * Typing never waits for the server. Loaded rows stay while newer ones are on
 * their way, and when a request fails.
 */
export const useServerRecordTable = ({ queryKey, queryFn, getRowId, pageSize = 25, searchDebounceMs = 250, enabled = true, staleTime, search: controlledSearch, initialSearch = "", onSearchChange, sort: controlledSort, initialSort = null, onSortChange, filters: controlledFilters, initialFilters = {}, onFiltersChange, }) => {
    const [search, setSearch] = useControllableState(controlledSearch, initialSearch, onSearchChange);
    const [sort, setSort] = useControllableUpdates(controlledSort, initialSort, onSortChange);
    const [filters, setFilters] = useControllableUpdates(controlledFilters, initialFilters, onFiltersChange);
    const wanted = search.trim();
    const sent = useDebouncedValue(wanted, searchDebounceMs);
    const query = useInfiniteQuery({
        queryKey: [...queryKey, { search: sent, sort, filters, pageSize }],
        queryFn: ({ pageParam, signal }) => queryFn({ search: sent, sort, filters, pageSize, signal, ...pageParam }),
        initialPageParam: { cursor: null, page: 1 },
        getNextPageParam: getNextPage,
        enabled,
        staleTime,
    });
    // A new search has no rows of its own until it succeeds. Until then the last
    // ones stay, but never those of another list, such as another tenant's.
    const list = hashKey(queryKey);
    const [kept, setKept] = useState();
    if (query.data && (kept?.data !== query.data || kept.list !== list))
        setKept({ list, data: query.data });
    const data = query.data ?? (kept?.list === list ? kept.data : undefined);
    const lastPage = data?.pages.at(-1);
    const lastParam = data?.pageParams.at(-1);
    const isWaiting = enabled && wanted !== sent;
    const loadingMore = query.isFetchingNextPage;
    const isUpdating = isWaiting || (query.isFetching && !loadingMore);
    const hasMore = query.data
        ? query.hasNextPage
        : // The rows of the last search. Their button stays in place meanwhile.
            isUpdating &&
                data !== undefined &&
                lastPage !== undefined &&
                lastParam !== undefined &&
                getNextPage(lastPage, data.pages, lastParam) !== null;
    const refetch = async () => {
        await query.refetch();
    };
    const loadMore = () => {
        if (isUpdating || !query.hasNextPage)
            return;
        // While a page is on its way, this joins that request.
        void query.fetchNextPage({ cancelRefetch: false });
    };
    const resetFilters = () => {
        setSearch("");
        setFilters({});
    };
    const isFiltered = wanted !== "" || Object.values(filters).some(({ length }) => length > 0);
    const rows = collectRows(data, getRowId);
    const tableProps = {
        mode: "server",
        rows,
        getRowId,
        search,
        onSearchChange: setSearch,
        sort,
        onSortChange: setSort,
        isFiltered,
        onResetFilters: resetFilters,
        totalCount: lastPage?.totalCount,
        hasMore,
        onLoadMore: loadMore,
        loading: data === undefined && isUpdating,
        loadingMore,
        refreshing: data !== undefined && isUpdating,
        error: query.isPaused
            ? "You are offline. The list loads when you are back online."
            : query.isFetchNextPageError
                ? null
                : query.error,
        // A failed page belongs to the end of the list. The rows above it are fine.
        loadMoreError: query.isFetchNextPageError && !query.isPaused ? query.error : null,
        onRefresh: () => void refetch(),
        onRetry: () => {
            if (query.isFetchNextPageError)
                loadMore();
            else
                void refetch();
        },
        onRetryLoadMore: loadMore,
    };
    return {
        /** Spread on a `RecordTable`, or pass the whole result to `DataScreen`. */
        tableProps,
        /** The TanStack query, for anything not covered here. */
        query,
        rows,
        totalCount: lastPage?.totalCount,
        search,
        setSearch,
        sort,
        setSort,
        filters,
        setFilters,
        isFiltered,
        /** Clears the search and every filter. The sort stays. */
        resetFilters,
        /** Loads every loaded page again. */
        refetch,
    };
};
