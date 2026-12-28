import { createContext, useContext } from "react";
import type { FilterBarState } from "../hooks/useFilterBar";
import type { SlotResolver } from "../theme/slots";
import type { ComponentStyles } from "../tokens/componentSlots";
import {
  isAtDefault,
  type AsyncOptionFacet,
  type OptionFacet,
} from "./filterModel";
import type { SearchableFilterSelection } from "./SearchableFilter";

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

export const FilterBarContext = createContext<FilterBarContextValue | null>(
  null,
);

export const useFilterBarContext = (): FilterBarContextValue => {
  const value = useContext(FilterBarContext);
  if (!value) throw new Error("This belongs inside a FilterBar.");
  return value;
};

/** Ties a list of options to one facet's part of the selection. */
export const useFacetSelection = <Row>(
  facet: OptionFacet<Row> | AsyncOptionFacet<Row>,
): SearchableFilterSelection & { atDefault: boolean } => {
  const { filters } = useFilterBarContext();
  const values = filters.selection[facet.key] ?? [];
  const atDefault = isAtDefault(facet, filters.selection);
  return facet.multiple
    ? {
        atDefault,
        multiple: true,
        value: values,
        onValueChange: (next, options) =>
          filters.setFacet(facet.key, next, options),
      }
    : {
        atDefault,
        multiple: false,
        value: values[0] ?? null,
        onValueChange: (next, option) =>
          filters.setFacet(facet.key, next, option ? [option] : []),
      };
};
