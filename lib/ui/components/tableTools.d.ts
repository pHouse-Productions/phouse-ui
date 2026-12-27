import type { ListControls } from "./listControls.js";
type Display = NonNullable<ListControls["display"]>;
type Sort = NonNullable<ListControls["sort"]>;
export declare const ViewSwitch: ({ display, iconOnly, }: {
    display: Display;
    iconOnly?: boolean;
}) => import("react").JSX.Element;
/** A box for every column, and a way back to how the table started. */
export declare const ColumnList: ({ display }: {
    display: Display;
}) => import("react").JSX.Element;
export declare const DirectionSwitch: ({ sort, short, }: {
    sort: Sort;
    /** Says "Asc" and "Desc", for the end of a line. */
    short?: boolean;
}) => import("react").JSX.Element | null;
/** The columns to sort by, and which way. */
export declare const SortList: ({ sort, onChosen, }: {
    sort: Sort;
    /** Runs after a choice, such as to go back. */
    onChosen?: () => void;
}) => import("react").JSX.Element;
/** Columns, view and refresh, at the end of a toolbar. */
export declare const TableTools: ({ display, refresh, narrow, }: Pick<ListControls, "display" | "refresh"> & {
    /** Shows only icons. */
    narrow?: boolean;
}) => import("react").JSX.Element | null;
export declare const RefreshButton: ({ refresh, quiet, }: {
    refresh: NonNullable<ListControls["refresh"]>;
    /** Without a frame, beside text. */
    quiet?: boolean;
}) => import("react").JSX.Element;
export {};
