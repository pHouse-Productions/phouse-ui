"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useSlots } from "../theme/slots.js";
import { DateRangePanel } from "./DateRangeFilter.js";
import { useFilterBarContext } from "./filterBarContext.js";
/** The calendar and quick ranges of one facet. In a chip or in the phone tray. */
export const FacetRange = ({ facet: { key, presets, today, min, max }, beside, }) => {
    const { filters } = useFilterBarContext();
    return (_jsx(DateRangePanel, { value: filters.getDateRange(key), onValueChange: (range) => filters.setDateRange(key, range), presets: presets, today: today, min: min, max: max, slot: useSlots("DateRangeFilter", undefined), beside: beside }));
};
