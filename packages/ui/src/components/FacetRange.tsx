import { useSlots } from "../theme/slots";
import { DateRangePanel } from "./DateRangeFilter";
import { useFilterBarContext } from "./filterBarContext";
import type { DateRangeFacet } from "./filterModel";

/** The calendar and quick ranges of one facet. In a chip or in the phone tray. */
export const FacetRange = <Row,>({
  facet: { key, presets, today, min, max },
  beside,
}: {
  facet: DateRangeFacet<Row>;
  beside: boolean;
}) => {
  const { filters } = useFilterBarContext();
  return (
    <DateRangePanel
      value={filters.getDateRange(key)}
      onValueChange={(range) => filters.setDateRange(key, range)}
      presets={presets}
      today={today}
      min={min}
      max={max}
      slot={useSlots("DateRangeFilter", undefined)}
      beside={beside}
    />
  );
};
