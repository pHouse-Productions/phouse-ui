"use client";
import { anyDate, decodeDateRange, encodeDateRange, formatDateRange, isInDateRange, } from "../utils/dateOnly.js";
/** The one value of a toggle that is on. A toggle that is off has none. */
export const toggleOnValue = "true";
export const setFacetValues = (selection, key, values) => {
    const { [key]: _previous, ...others } = selection;
    return values.length === 0 ? others : { ...others, [key]: [...values] };
};
/** The chosen days of a `dateRange` facet. */
export const getFacetRange = (selection, key) => decodeDateRange(selection[key]?.[0]);
export const setFacetRange = (selection, key, range) => setFacetValues(selection, key, [encodeDateRange(range)].filter(Boolean));
/** Adds or removes a value. A single-choice facet swaps to the new value. */
export const toggleFacet = (selection, facet, value) => {
    const current = selection[facet.key] ?? [];
    const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : facet.multiple
            ? [...current, value]
            : [value];
    return setFacetValues(selection, facet.key, next);
};
/** The value a filter clears back to, as a list. Most filters clear to nothing. */
export const getDefaultValues = (facet) => !facet ||
    facet.kind === "toggle" ||
    facet.type === "dateRange" ||
    facet.multiple ||
    facet.defaultValue === undefined
    ? []
    : [facet.defaultValue];
/** What every filter is at before anyone changes one, and after "Clear all". */
export const getDefaultSelection = (facets) => Object.fromEntries(facets
    .map((facet) => [facet.key, getDefaultValues(facet)])
    .filter(([, values]) => values.length > 0));
/** The filter is on its `defaultValue`, so it does not count as active. */
export const isAtDefault = (facet, selection) => {
    const [normal] = getDefaultValues(facet);
    const values = selection[facet.key] ?? [];
    return normal !== undefined && values.length === 1 && values[0] === normal;
};
/**
 * Removable chips in the order the facets and options are listed. `known` names
 * the values that an async facet does not list now. A facet at its `defaultValue` has
 * none.
 */
export const getFilterChips = (facets, selection, known = {}) => facets.flatMap((facet) => {
    const { key, label } = facet;
    if (isAtDefault(facet, selection))
        return [];
    const chosen = getChosenOptions(facet, selection, known);
    return chosen.map((option) => ({
        id: `${key}:${option.value}`,
        facetKey: key,
        value: option.value,
        label: facet.kind === "toggle" ? label : `${label}: ${option.label}`,
    }));
});
/** The chosen values of one facet with their names. */
export const getChosenOptions = (facet, selection, known = {}) => {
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
        return values.map((value) => named.find((option) => option.value === value) ?? {
            value,
            label: value,
        });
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
export const matchesFacets = (row, facets, selection) => facets.every((facet) => {
    const wanted = selection[facet.key] ?? [];
    if (wanted.length === 0)
        return true;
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
export const matchesSearch = (text, query) => {
    const haystack = text.toLowerCase();
    return query
        .toLowerCase()
        .split(/\s+/)
        .every((word) => haystack.includes(word));
};
