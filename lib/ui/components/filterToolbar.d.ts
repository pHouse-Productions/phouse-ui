import type { FilterFacet } from "./filterModel.js";
import type { IconComponent } from "./icon.js";
/** A facet's own icon, or one that says what kind of filter it is. */
export declare const getFacetIcon: <Row>(facet: FilterFacet<Row>) => IconComponent;
export type ToolbarFit = {
    /** Columns shows only its icon. */
    narrowTools: boolean;
    /** Chips show only an icon and a count. */
    compactChips: boolean;
};
/**
 * What fits on one line of the toolbar's own width, which beside an open record
 * is much less than the window. Buttons lose their words before chips do.
 */
export declare const fitToolbar: ({ width, hasSearch, labels, hasDisplay, hasRefresh, }: {
    width: number;
    hasSearch: boolean;
    /** Labels of the chips. */
    labels: readonly string[];
    hasDisplay: boolean;
    hasRefresh: boolean;
}) => ToolbarFit;
