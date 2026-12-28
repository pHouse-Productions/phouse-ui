import type { FilterBarState } from "../hooks/useFilterBar.js";
import type { SlotResolver } from "../theme/slots.js";
import type { ComponentStyles } from "../tokens/componentSlots.js";
import { type AsyncOptionFacet, type OptionFacet } from "./filterModel.js";
import type { SearchableFilterSelection } from "./SearchableFilter.js";
/** What a `FilterBar` shares with the chips, pills and tray rows inside it. */
export type FilterBarContextValue = {
    /** Without what needs the type of a row. */
    filters: Omit<FilterBarState<never>, "filterRows">;
    slot: SlotResolver<"FilterBar">;
    /** The bar's own slots, in the words of the chip and its list. */
    chipStyles: ComponentStyles<"SearchableFilter">;
    resultCount: number | undefined;
    /** Words on the phone's filter button. */
    trayLabel: string | undefined;
};
export declare const FilterBarContext: import("react").Context<FilterBarContextValue | null>;
export declare const useFilterBarContext: () => FilterBarContextValue;
/** Ties a list of options to one facet's part of the selection. */
export declare const useFacetSelection: <Row>(facet: OptionFacet<Row> | AsyncOptionFacet<Row>) => SearchableFilterSelection & {
    atDefault: boolean;
};
