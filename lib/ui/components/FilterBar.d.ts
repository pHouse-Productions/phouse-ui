import { type FilterBarState, type UseFilterBarOptions } from "../hooks/useFilterBar.js";
import { type SlotProps } from "../theme/slots.js";
export type FilterBarProps<Row> = SlotProps<"FilterBar"> & {
    searchable?: boolean;
    searchPlaceholder?: string;
    /**
     * Wait after the last key before `setSearch` runs, for a search kept in the
     * URL. Defaults to 0. `useServerRecordTable` already waits by itself.
     */
    searchDebounceMs?: number;
    /**
     * `popover` (default) gives each filter a chip that opens a list, and phones
     * one button for all of them. `pills` lays the options of every plain facet out
     * in a row. Date ranges and async facets stay chips.
     */
    presentation?: "popover" | "pills";
    /**
     * What shows while filters are on. With `clear` (default) each filter's own chip
     * shows its value and an ×, followed by "Clear all". `chips` adds a line with one
     * removable chip per value. Phones always have that line, because their filters
     * are behind one button.
     */
    activeFilters?: "chips" | "clear";
    /** Matching records, shown on the phone tray's button. */
    resultCount?: number;
} & ((UseFilterBarOptions<Row> & {
    filters?: undefined;
}) | {
    /** State from `useFilterBar`, to share it with a `RecordTable`. */
    filters: FilterBarState<Row>;
});
/**
 * Search and filters above a list. Each filter is a compact chip that opens its
 * own list. Phones get one button and a bottom sheet.
 */
export declare const FilterBar: <Row>(props: FilterBarProps<Row>) => import("react").JSX.Element;
