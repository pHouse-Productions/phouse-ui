"use client";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { keepWithinList, useOptionSearch, } from "./useOptionSearch.js";
/**
 * A filter whose choices your server searches, for `DataScreen`, `FilterBar` or
 * `useFilterBar`. It asks nothing until it opens, cancels old requests, and keeps
 * the names of every choice it has seen.
 */
export const useAsyncFilterFacet = ({ key, label, icon, multiple, value = () => [], selected = [], selectedOptions: given = [], loadSelected, onOpenChange, ...search }) => {
    const { query, options, list, listProps, setOpen, ...rest } = useOptionSearch(search);
    // One tenant's names never show under another's.
    const [seen, setSeen] = useState({ list, options: [], names: new Map() });
    if (seen.list !== list || seen.options !== options)
        setSeen({
            list,
            options,
            names: new Map([
                ...(seen.list === list ? seen.names : []),
                ...options.map((option) => [option.value, option]),
            ]),
        });
    const names = seen.list === list ? seen.names : new Map();
    const unnamed = selected.filter((item) => !names.has(item) && !given.some((option) => option.value === item));
    const loaded = useQuery({
        queryKey: [...search.queryKey, { selected: [...unnamed].sort() }],
        queryFn: ({ signal }) => loadSelected?.({ values: unnamed, signal }) ?? Promise.resolve([]),
        enabled: search.enabled !== false &&
            loadSelected !== undefined &&
            unnamed.length > 0,
        staleTime: search.staleTime,
        placeholderData: keepWithinList(list),
    });
    const facet = {
        type: "async",
        key,
        label,
        icon,
        multiple,
        value,
        options,
        selectedOptions: [...names.values(), ...given, ...(loaded.data ?? [])],
        ...listProps,
        onOpenChange: (isOpen) => {
            setOpen(isOpen);
            onOpenChange?.(isOpen);
        },
    };
    return {
        /** Put it in `facets`. */
        facet,
        /** The TanStack query for the current search. */
        query,
        /** The text the server was last asked for. */
        search: rest.search,
    };
};
