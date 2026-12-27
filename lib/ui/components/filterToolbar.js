"use client";
import CalendarRange from "lucide-react-native/icons/calendar-range";
import ListFilter from "lucide-react-native/icons/list-filter";
/** A facet's own icon, or one that says what kind of filter it is. */
export const getFacetIcon = (facet) => facet.icon ?? (facet.type === "dateRange" ? CalendarRange : ListFilter);
const gap = 8;
const letter = 7.2;
const searchRoom = 200;
/** Padding, icon, arrow and the gaps between them. */
const chipChrome = 76;
const columnsRoom = { words: 108, icon: 36 };
const viewRoom = 80;
const buttonRoom = 36;
/**
 * What fits on one line of the toolbar's own width, which beside an open record
 * is much less than the window. Buttons lose their words before chips do.
 */
export const fitToolbar = ({ width, hasSearch, labels, hasDisplay, hasRefresh, }) => {
    const room = (columns) => [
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
