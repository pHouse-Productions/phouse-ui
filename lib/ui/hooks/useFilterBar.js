"use client";
import { useState } from "react";
import { getChosenOptions, getDefaultSelection, getDefaultValues, getFacetRange, getFilterChips, matchesFacets, matchesSearch, setFacetRange, setFacetValues, toggleFacet, toggleOnValue, } from "../components/filterModel.js";
import { createListControlsStore } from "../components/listControls.js";
import { useControllableState } from "../platform/useControllableState.js";
/** Search and filters for a list, shared by a `FilterBar` and its table. */
export const useFilterBar = ({ facets, search: controlledSearch, defaultSearch = "", onSearchChange, selection: controlledSelection, defaultSelection, onSelectionChange, searchText, }) => {
    const [search, setSearch] = useControllableState(controlledSearch, defaultSearch, onSearchChange);
    const [selection, setSelection] = useControllableState(controlledSelection, { ...getDefaultSelection(facets), ...defaultSelection }, onSelectionChange);
    /** An emptied facet goes back to its `defaultValue`, if it has one. */
    const setValues = (key, values) => setSelection(setFacetValues(selection, key, values.length > 0
        ? values
        : getDefaultValues(facets.find((facet) => facet.key === key))));
    // An async list drops its options at the next search. Their names stay here.
    const [known, setKnown] = useState({});
    const remember = (key, options) => {
        if (options.length === 0)
            return;
        setKnown((current) => {
            const values = new Set(options.map(({ value }) => value));
            const others = (current[key] ?? []).filter(({ value }) => !values.has(value));
            return { ...current, [key]: [...others, ...options] };
        });
    };
    const [clearCount, setClearCount] = useState(0);
    const [controls] = useState(createListControlsStore);
    const chips = getFilterChips(facets, selection, known);
    const matchesFilters = (row) => matchesFacets(row, facets, selection);
    const matches = (row) => matchesFilters(row) &&
        (searchText === undefined || matchesSearch(searchText(row), search));
    return {
        facets,
        search,
        setSearch,
        selection,
        isSelected: (key, value) => selection[key]?.includes(value) ?? false,
        /**
         * Replaces a facet's values. `null` clears it. `options` names the values of
         * an async facet, so chips can show them after the next search.
         */
        setFacet: (key, value, options = []) => {
            remember(key, options);
            setValues(key, value === null ? [] : typeof value === "string" ? [value] : value);
        },
        /** A facet's chosen values with their names. */
        getSelectedOptions: (key) => {
            const facet = facets.find((item) => item.key === key);
            return facet ? getChosenOptions(facet, selection, known) : [];
        },
        toggleFacetValue: (key, value) => {
            const facet = facets.find((item) => item.key === key);
            if (!facet || facet.type === "dateRange")
                return;
            if (facet.kind === "toggle") {
                setSelection(toggleFacet(selection, { key }, toggleOnValue));
                return;
            }
            if (facet.type === "async")
                remember(key, (facet.options ?? []).filter((option) => option.value === value));
            setValues(key, toggleFacet(selection, facet, value)[key] ?? []);
        },
        /** Whether a `toggle` facet is on. */
        isToggled: (key) => selection[key]?.includes(toggleOnValue) ?? false,
        /** Turns a `toggle` facet on or off. */
        setToggle: (key, isOn) => setSelection(setFacetValues(selection, key, isOn ? [toggleOnValue] : [])),
        /** The days of a `dateRange` facet. Both ends are null for any date. */
        getDateRange: (key) => getFacetRange(selection, key),
        setDateRange: (key, range) => setSelection(setFacetRange(selection, key, range)),
        /** One removable chip per chosen value. */
        chips,
        removeFilter: (chip) => setValues(chip.facetKey, (selection[chip.facetKey] ?? []).filter((value) => value !== chip.value)),
        /** How many values are chosen. The search and a `defaultValue` do not count. */
        activeCount: chips.length,
        /** A search or a filter is on. */
        isActive: chips.length > 0 || search.trim() !== "",
        /** Clears the search, and every filter back to its `defaultValue` or to none. */
        clearAll: () => {
            setSearch("");
            setSelection(getDefaultSelection(facets));
            setClearCount((count) => count + 1);
        },
        /**
         * Goes up with every `clearAll`, so a search field that waits before it
         * reports can drop text it has not sent yet.
         */
        clearCount,
        /** Checks the facets only. */
        matchesFilters,
        /** Checks the facets, and the search when `searchText` is set. */
        matches,
        /**
         * Carries the table's sort, columns and refresh to the bar. `FilterBar` and
         * `RecordTable` use it by themselves.
         */
        controls,
        filterRows: (rows) => rows.filter(matches),
    };
};
