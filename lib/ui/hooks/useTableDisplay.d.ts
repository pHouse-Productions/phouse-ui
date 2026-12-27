import { type RecordColumn } from "../components/recordColumn.js";
/** `table` has rows and columns. `cards` shows each record as a card. */
export type TableView = "table" | "cards";
/**
 * Where choices are kept between visits. `AsyncStorage`, `localStorage` and most
 * other key-value stores fit as they are.
 */
export type TableDisplayStorage = {
    getItem: (key: string) => string | null | Promise<string | null>;
    setItem: (key: string, value: string) => unknown;
};
export type UseTableDisplayOptions<Row> = {
    columns: readonly RecordColumn<Row>[];
    /** Names the saved choices, such as `"jobs"`. Nothing is saved without it. */
    storageKey?: string;
    /**
     * Defaults to the browser's `localStorage`. On a phone the choices last until
     * the app closes, unless you pass a store such as `AsyncStorage`.
     */
    storage?: TableDisplayStorage;
    /** Defaults to a table on wide screens and cards on phones. */
    defaultView?: TableView;
};
type Choices = {
    hidden: readonly string[];
    /** Null follows the screen's width. */
    view: TableView | null;
};
/** Browsers can refuse storage, such as in a private window. */
export declare const defaultDisplayStorage: TableDisplayStorage;
/** Null for anything this hook did not write. */
export declare const parseDisplayChoices: (text: string | null) => Choices | null;
/**
 * Which columns a table shows, and whether it is a table or cards. Pass the
 * result to a `RecordTable` as `display`.
 */
export declare const useTableDisplay: <Row>({ columns, storageKey, storage, defaultView, }: UseTableDisplayOptions<Row>) => {
    /** Every column, for a list of boxes to tick. */
    columnOptions: {
        key: string;
        label: string;
        visible: boolean;
        /** Always shown, such as the column that names the record. */
        locked: boolean;
    }[];
    /** Keys of the hidden columns. */
    hiddenColumns: string[];
    toggleColumn: (key: string) => void;
    /** What someone chose, or null to follow the screen's width. */
    view: TableView | null;
    setView: (view: TableView) => void;
    /** Someone changed a column or the view. */
    isCustomized: boolean;
    /** Shows the columns and the view the app starts with. */
    reset: () => void;
};
export type TableDisplay = ReturnType<typeof useTableDisplay<unknown>>;
export {};
