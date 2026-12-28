import { type ReactNode } from "react";
import { type FilterBarState, type UseFilterBarOptions } from "../hooks/useFilterBar.js";
import { type SlotProps } from "../theme/slots.js";
import { type ChipLayout } from "./filterToolbar.js";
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
    /**
     * What chips do when they do not fit on one line. `auto` (default) keeps their words
     * and wraps, and shows only icons in a bar narrower than 640px. `wrap` always keeps the
     * words. `compact` always shows icons, with the words in a tooltip.
     */
    chipLayout?: ChipLayout;
    /**
     * Words on the phone's filter button, such as "Filters". Without it the button shows
     * only an icon.
     */
    trayLabel?: string;
    /** Matching records, shown on the phone tray's button. */
    resultCount?: number;
    /**
     * Your own buttons at the end of the toolbar, such as "New" and an `ActionMenu`. On
     * phones they share one line with the search, so prefer an `IconButton` there.
     */
    actions?: ReactNode;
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
