import { type FilterBarProps, type FilterFacet, type RecordColumn, type RecordTableProps, type ScreenHeaderProps, type SlotStyles, type UseTableDisplayOptions } from "../ui/index.js";
import { type ReactNode } from "react";
import { type StyleProp, type ViewStyle } from "react-native";
import type { ServerRecordTable, ServerTableProps } from "./useServerRecordTable.js";
export type DataScreenSlots = {
    root: ViewStyle;
    /** Around the header, the filters and the table. */
    content: ViewStyle;
    /** The open record beside the list. Phones use a `Drawer` instead. */
    detail: ViewStyle;
};
export type DataScreenDetailContext = {
    close: () => void;
    /** `pane` sits beside the list. `overlay` covers it. */
    presentation: "pane" | "overlay";
};
export type DataScreenProps<Row> = {
    /** The result of `useServerRecordTable`. */
    list: ServerRecordTable<Row>;
    header: ScreenHeaderProps;
    columns: readonly RecordColumn<Row>[];
    /** Fewer columns for the narrower list beside an open record. */
    columnsBesideDetail?: readonly RecordColumn<Row>[];
    /**
     * Filters above the table. A `dateRange` facet adds a range of days, and
     * `useAsyncFilterFacet` makes one that your server searches.
     */
    facets?: readonly FilterFacet<Row>[];
    searchPlaceholder?: string;
    /** Names a row for screen readers, for example "Open PR-2048". */
    getRowLabel?: (row: Row) => string;
    /**
     * Draws the open record, often as a `RecordDetailView` with
     * `onClose={close}`. Without it, use `tableProps.onRowPress` to go elsewhere.
     */
    renderDetail?: (row: Row, context: DataScreenDetailContext) => ReactNode;
    /** Names the open record's panel. Defaults to "Details". */
    getDetailTitle?: (row: Row) => string;
    /** Controls the open record, for example from the URL. */
    activeRowId?: string | null;
    initialActiveRowId?: string | null;
    onActiveRowIdChange?: (id: string | null) => void;
    /**
     * The open record when the list may not have loaded it, such as one from a
     * link. The list's own row wins.
     */
    activeRow?: Row | null;
    /** Width of the panel beside the list. Defaults to 420. */
    detailWidth?: number;
    /**
     * Column choices and the table or cards view, which people change in the toolbar
     * or the phone filter sheet. `storageKey` names the saved choices, and `storage`
     * is where they go. Leave it out for a fixed table.
     */
    display?: Omit<UseTableDisplayOptions<Row>, "columns">;
    /**
     * Adds pull to refresh on phones and a refresh button elsewhere. Defaults to
     * true.
     */
    refreshable?: boolean;
    /** Anything between the filters and the table, such as a `Banner`. */
    children?: ReactNode;
    /** More props for the table, such as `selectable` and `bulkActions`. */
    tableProps?: Partial<Omit<RecordTableProps<Row>, keyof ServerTableProps<Row> | "columns" | "activeRowId" | "filterState" | "display">>;
    /** More props for the filters, such as `styles`. */
    filterBarProps?: Pick<FilterBarProps<Row>, "searchable" | "searchDebounceMs" | "presentation" | "activeFilters" | "chipLayout" | "trayLabel" | "styles" | "style">;
    styles?: SlotStyles<DataScreenSlots>;
    style?: StyleProp<ViewStyle>;
};
/**
 * A whole screen for one list: header, filters, table and the open record. It
 * fills its parent and scrolls by itself, so do not put it in a scroll view.
 */
export declare const DataScreen: <Row>({ list, header, columns, columnsBesideDetail, facets, searchPlaceholder, getRowLabel, renderDetail, getDetailTitle, activeRowId: controlledId, initialActiveRowId, onActiveRowIdChange, activeRow, detailWidth, display: displayOptions, refreshable, children, tableProps, filterBarProps, styles: slotStyles, style, }: DataScreenProps<Row>) => import("react").JSX.Element;
