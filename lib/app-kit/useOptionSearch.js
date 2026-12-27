"use client";
import { hashKey, useQuery, } from "@tanstack/react-query";
import { useState } from "react";
/** A stable empty list, so a render without an answer changes nothing. */
const noOptions = [];
/**
 * The last answer stays until the next arrives, unless the list itself changed.
 * The last part of a query's key is what it asked for.
 */
export const keepWithinList = (list) => (previous, previousQuery) => previousQuery && hashKey(previousQuery.queryKey.slice(0, -1)) === list
    ? previous
    : undefined;
/** The query behind a list of options that opens and searches. */
export const useOptionSearch = ({ queryKey, queryFn, searchDebounceMs = 250, enabled = true, staleTime, }) => {
    const [search, setSearch] = useState("");
    const [isOpen, setOpen] = useState(false);
    const list = hashKey(queryKey);
    const query = useQuery({
        queryKey: [...queryKey, { search }],
        queryFn: ({ signal }) => queryFn({ search, signal }),
        // A form full of closed fields sends nothing.
        enabled: enabled && isOpen,
        staleTime,
        placeholderData: keepWithinList(list),
    });
    return {
        query,
        search,
        /** Changes when the list itself does, such as for another tenant. */
        list,
        options: query.data ?? noOptions,
        setOpen,
        /** What a list with a search field needs to show the query. */
        listProps: {
            onSearchChange: (text) => setSearch(text.trim()),
            searchDebounceMs,
            loading: query.isFetching && (query.isPending || query.isPlaceholderData),
            error: query.isPaused
                ? "You are offline."
                : query.error && (query.error.message || "The search did not work."),
            onRetry: () => void query.refetch(),
        },
    };
};
