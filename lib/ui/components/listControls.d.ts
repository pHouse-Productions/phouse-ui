import type { TableDisplay, TableView } from "../hooks/useTableDisplay.js";
import type { RecordNoun } from "./recordNoun.js";
import type { SortState } from "./recordQuery.js";
/** What a table lets people change besides its search and filters. */
export type ListControls = {
    sort: {
        options: readonly {
            key: string;
            label: string;
        }[];
        value: SortState | null;
        onChange: (sort: SortState | null) => void;
        /** People can go back to the list's own order. */
        canReset: boolean;
    } | null;
    display: (TableDisplay & {
        shownView: TableView;
    }) | null;
    refresh: {
        onRefresh: () => void;
        refreshing: boolean;
    } | null;
    /** What the table calls its rows. Null while there is no table. */
    noun: RecordNoun | null;
};
/**
 * Joins a `FilterBar` and the `RecordTable` below it. The table owns its sort,
 * columns and refresh, and the bar draws the buttons for them.
 */
export declare const createListControlsStore: () => {
    getSnapshot: () => ListControls;
    subscribe: (listener: () => void) => () => undefined;
    publish: (next: ListControls) => void;
    withdraw: () => void;
    /** The bar's phone sheet, while there is one. */
    setTray: (open: (() => void) | null) => void;
    /** False when no bar can show the sheet. */
    openTray: () => boolean;
};
export type ListControlsStore = ReturnType<typeof createListControlsStore>;
export declare const useListControls: (store: ListControlsStore) => ListControls;
/** Hands a table's controls to the bar that shares its filters. */
export declare const usePublishControls: (store: ListControlsStore | undefined, controls: ListControls) => void;
