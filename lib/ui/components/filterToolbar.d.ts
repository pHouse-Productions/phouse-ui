import type { FilterFacet } from "./filterModel.js";
import type { IconComponent } from "./icon.js";
/** A facet's own icon, or one that says what kind of filter it is. */
export declare const getFacetIcon: <Row>(facet: FilterFacet<Row>) => IconComponent;
/** Stays in view on a phone, outside the filter sheet. */
export declare const isPinned: <Row>(facet: FilterFacet<Row>) => boolean;
/**
 * What chips do when one line is too short for them. `wrap` keeps their words and starts
 * a new line, and `compact` leaves only icons. `auto` wraps from 640px of its own width.
 */
export type ChipLayout = "wrap" | "compact" | "auto";
export type ToolbarFit = {
    /** Columns shows only its icon. */
    narrowTools: boolean;
    /** Chips show only an icon and a count. */
    compactChips: boolean;
};
/**
 * What fits on one line of the toolbar's own width, which beside an open record
 * is much less than the window. Buttons lose their words before chips do, and chips only
 * where there is no room to wrap.
 */
export declare const fitToolbar: ({ width, hasSearch, labels, hasDisplay, hasRefresh, actionsWidth, chipLayout, }: {
    width: number;
    hasSearch: boolean;
    /** Labels of the chips. */
    labels: readonly string[];
    hasDisplay: boolean;
    hasRefresh: boolean;
    /** What the app's own buttons take. */
    actionsWidth?: number;
    chipLayout?: ChipLayout;
}) => ToolbarFit;
