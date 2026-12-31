import { type ReactNode } from "react";
import type { TableDisplay } from "../hooks/useTableDisplay.js";
import { type UseRecordTableOptions } from "../hooks/useRecordTable.js";
import { type SlotProps } from "../theme/slots.js";
import { type RecordColumn } from "./recordColumn.js";
import { type RecordNoun } from "./recordNoun.js";
import type { RecordFilter } from "./recordQuery.js";
import { type RecordBulkAction } from "./recordTableParts.js";
export type { RecordColumn } from "./recordColumn.js";
export type RecordTableProps<Row> = SlotProps<"RecordTable"> & Pick<UseRecordTableOptions<Row>, "mode" | "search" | "onSearchChange" | "sort" | "initialSort" | "onSortChange" | "allowSortReset" | "filterValues" | "onFiltersChange" | "isFiltered" | "onResetFilters" | "totalCount" | "hasMore" | "loadingMore" | "onLoadMore"> & {
    "aria-label": string;
    rows: readonly Row[];
    columns: readonly RecordColumn<Row>[];
    getRowId: (row: Row) => string;
    /** Names the row for screen readers, for example "Open PR-2048". */
    getRowLabel?: (row: Row) => string;
    onRowPress?: (row: Row) => void;
    /**
     * Makes each row or card a real link on the web, so people can open it in a new
     * tab. A plain click still runs `onRowPress` when there is one. Phones ignore it,
     * and so does a row without an address.
     */
    getRowHref?: (row: Row) => string | undefined;
    /**
     * How deep a row sits under the ones above it, for grouped records. 0 (default)
     * is the top. It indents the title, or the whole card. Send `rows` in the order
     * of the groups, and turn sorting off on the columns.
     */
    getRowDepth?: (row: Row) => number;
    /**
     * Totals under the rows, by column key. Hidden columns leave theirs out. Cards
     * show them on a last card. The table never adds anything up itself.
     */
    summaryRow?: Readonly<Record<string, ReactNode>>;
    /** Why the next page did not load. The last bar shows it, with "Retry". */
    loadMoreError?: string | Error | null;
    /** Defaults to asking for the next page again. */
    onRetryLoadMore?: () => void;
    /**
     * Replaces the words of the count, for a list whose pages are not records, such as
     * "60 workouts · 30 of 95 days".
     */
    footerLabel?: string;
    /**
     * Your own last bar, inside the table's frame and under the totals. It replaces
     * the count and "Load more", so add what you still need from them.
     */
    footer?: ReactNode;
    /**
     * Leaves out the last bar and the count, and any `footer`. "Load more" goes with
     * them, so use it for a short list that is all here.
     */
    hideFooter?: boolean;
    /**
     * What decides between rows and cards. `viewport` (default) is the window's width.
     * `container` is the table's own, for a table in a side pane. Both change at 768px.
     */
    responsiveBy?: "viewport" | "container";
    /**
     * What the rows are, such as `"job"` or `{ singular: "entry", plural: "entries" }`.
     * The count and the messages use it. Defaults to "record".
     */
    recordNoun?: RecordNoun;
    /** Marks the row whose record is open beside the list or over it. */
    activeRowId?: string | null;
    /**
     * Scrolls to the active row when it changes, as little as needed. Only browsers can.
     */
    keepActiveRowVisible?: boolean;
    /**
     * Turns on the Up and Down keys while a row has the focus. Gets the id of the row
     * they move to, so set `activeRowId` to it. Web only.
     */
    onActiveRowChange?: (key: string) => void;
    /** Buttons for one row, such as an `ActionMenu`. They never open the row. */
    rowActions?: (row: Row) => ReactNode;
    /**
     * Where a card puts `rowActions`. `corner` (default) tucks them into the top corner,
     * past the card's padding. `inline` centers them at the end, inside the padding.
     * Rows look the same with both.
     */
    rowActionsPlacement?: "corner" | "inline";
    /** Width of the `rowActions` column. Defaults to 44. */
    rowActionsWidth?: number;
    searchable?: boolean;
    searchPlaceholder?: string;
    filters?: readonly RecordFilter<Row>[];
    /**
     * Pass `useFilterBar()` to share it with a `FilterBar`. Hides the table's own
     * search. The bar then also shows this table's sort, columns and refresh.
     */
    filterState?: UseRecordTableOptions<Row>["filterState"];
    /** Shows this many rows at first, with a "Load more" button for the rest. */
    pageSize?: number;
    /** Shown when there are no rows at all. */
    emptyState?: ReactNode;
    /** The first rows are on their way. */
    loading?: boolean;
    /** Newer rows are on their way. The current ones stay. */
    refreshing?: boolean;
    /**
     * Loads the list again. Adds a refresh button to the toolbar. For pull to
     * refresh on phones, give the `KeyboardSafeView` around it the same function.
     */
    onRefresh?: () => void;
    /**
     * Column choices and the table or cards view, from `useTableDisplay`. Adds
     * their buttons to the toolbar, and to the phone filter sheet.
     */
    display?: TableDisplay;
    /** Loaded rows stay under a message. Without rows it fills the table. */
    error?: string | Error | null;
    onRetry?: () => void;
    /** Adds a box to each row, and one that ticks every visible row. */
    selectable?: boolean;
    /** Controls the ticked rows. Leave it out to let the table own them. */
    selectedIds?: readonly string[];
    onSelectedIdsChange?: (ids: string[]) => void;
    /** Buttons that show while rows are ticked. */
    bulkActions?: readonly RecordBulkAction[];
};
/**
 * Records in rows, or in cards on a phone. By default it searches, sorts and
 * pages `rows` itself. With `mode="server"` it shows `rows` as they are, and your
 * server does that work.
 */
export declare const RecordTable: <Row>({ "aria-label": ariaLabel, rows, columns: allColumns, mode, getRowId, getRowLabel, onRowPress, getRowHref, getRowDepth, summaryRow, loadMoreError, onRetryLoadMore, footerLabel, footer: ownFooter, hideFooter, responsiveBy, recordNoun, activeRowId, keepActiveRowVisible, onActiveRowChange, rowActions, rowActionsPlacement, rowActionsWidth, filterState, searchable, searchPlaceholder, filters, emptyState, loading, refreshing, loadingMore, error, onRetry, onRefresh, display, selectable, selectedIds, onSelectedIdsChange, bulkActions, styles: slotStyles, style, ...query }: RecordTableProps<Row>) => import("react").JSX.Element;
