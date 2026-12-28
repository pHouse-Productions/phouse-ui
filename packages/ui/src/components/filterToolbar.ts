import CalendarRange from "lucide-react-native/icons/calendar-range";
import ListFilter from "lucide-react-native/icons/list-filter";
import type { FilterFacet } from "./filterModel";
import type { IconComponent } from "./icon";

/** A facet's own icon, or one that says what kind of filter it is. */
export const getFacetIcon = <Row>(facet: FilterFacet<Row>): IconComponent =>
  facet.icon ?? (facet.type === "dateRange" ? CalendarRange : ListFilter);

/** Stays in view on a phone, outside the filter sheet. */
export const isPinned = <Row>(facet: FilterFacet<Row>): boolean =>
  facet.pinned === true;

const gap = 8;
const letter = 7.2;
const searchRoom = 200;
/** Padding, icon, arrow and the gaps between them. */
const chipChrome = 76;
const columnsRoom = { words: 108, icon: 36 };
const viewRoom = 80;
const buttonRoom = 36;

/** From this width a toolbar has room for a second line of whole chips. */
const wrapFrom = 640;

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
export const fitToolbar = ({
  width,
  hasSearch,
  labels,
  hasDisplay,
  hasRefresh,
  actionsWidth = 0,
  chipLayout = "auto",
}: {
  width: number;
  hasSearch: boolean;
  /** Labels of the chips. */
  labels: readonly string[];
  hasDisplay: boolean;
  hasRefresh: boolean;
  /** What the app's own buttons take. */
  actionsWidth?: number;
  chipLayout?: ChipLayout;
}): ToolbarFit => {
  const room = (columns: number) =>
    [
      ...(hasSearch ? [searchRoom] : []),
      ...labels.map((label) => chipChrome + label.length * letter),
      ...(hasDisplay ? [columns, viewRoom] : []),
      ...(hasRefresh ? [buttonRoom] : []),
      ...(actionsWidth > 0 ? [actionsWidth] : []),
    ].reduce((sum, item) => sum + item + gap, -gap);
  return {
    narrowTools: room(columnsRoom.words) > width,
    compactChips:
      chipLayout === "compact" ||
      (chipLayout === "auto" &&
        width < wrapFrom &&
        room(columnsRoom.icon) > width),
  };
};
