"use client";
import { createContext, useContext } from "react";
import { isAtDefault, } from "./filterModel.js";
export const FilterBarContext = createContext(null);
export const useFilterBarContext = () => {
    const value = useContext(FilterBarContext);
    if (!value)
        throw new Error("This belongs inside a FilterBar.");
    return value;
};
/** Ties a list of options to one facet's part of the selection. */
export const useFacetSelection = (facet) => {
    const { filters } = useFilterBarContext();
    const values = filters.selection[facet.key] ?? [];
    const atDefault = isAtDefault(facet, filters.selection);
    return facet.multiple
        ? {
            atDefault,
            multiple: true,
            value: values,
            onValueChange: (next, options) => filters.setFacet(facet.key, next, options),
        }
        : {
            atDefault,
            multiple: false,
            value: values[0] ?? null,
            onValueChange: (next, option) => filters.setFacet(facet.key, next, option ? [option] : []),
        };
};
