import CalendarRange from "lucide-react-native/icons/calendar-range";
import ListFilter from "lucide-react-native/icons/list-filter";
import type { FilterFacet } from "./filterModel";
import type { IconComponent } from "./icon";

/** A facet's own icon, or one that says what kind of filter it is. */
export const getFacetIcon = <Row>(facet: FilterFacet<Row>): IconComponent =>
  facet.icon ?? (facet.type === "dateRange" ? CalendarRange : ListFilter);

const gap = 8;
const letter = 7.2;
const searchRoom = 200;
/** Padding, icon, arrow and the gaps between them. */
const chipChrome = 76;
const columnsRoom = { words: 108, icon: 36 };
const viewRoom = 80;
const buttonRoom = 36;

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
export const fitToolbar = ({
  width,
  hasSearch,
  labels,
  hasDisplay,
  hasRefresh,
}: {
  width: number;
  hasSearch: boolean;
  /** Labels of the chips. */
  labels: readonly string[];
  hasDisplay: boolean;
  hasRefresh: boolean;
}): ToolbarFit => {
  const room = (columns: number) =>
    [
      ...(hasSearch ? [searchRoom] : []),
      ...labels.map((label) => chipChrome + label.length * letter),
      ...(hasDisplay ? [columns, viewRoom] : []),
      ...(hasRefresh ? [buttonRoom] : []),
    ].reduce((sum, item) => sum + item + gap, -gap);
  return {
    narrowTools: room(columnsRoom.words) > width,
    compactChips: room(columnsRoom.icon) > width,
  };
};
