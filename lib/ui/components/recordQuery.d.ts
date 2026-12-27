export type RecordValue = string | number | Date | null | undefined;
export type RecordValueType = "string" | "number" | "date";
export type SortDirection = "asc" | "desc";
export type SortState = {
    key: string;
    direction: SortDirection;
};
/** The part of a column that search and sort need. */
export type QueryColumn<Row> = {
    key: string;
    value: (row: Row) => RecordValue;
    /** How to compare values. Dates accept Date objects or ISO strings. */
    type?: RecordValueType;
    format?: (row: Row) => string;
    searchable?: boolean;
    /** Extra text to search, for details that `render` shows in the cell. */
    searchText?: (row: Row) => string;
};
export type RecordFilter<Row> = {
    key: string;
    label: string;
    options: readonly {
        value: string;
        label: string;
    }[];
    value: (row: Row) => string;
};
/** Selected option per filter key. A missing or null entry means "all". */
export type FilterSelection = Readonly<Record<string, string | null>>;
/** Every search word must appear somewhere in the row's searchable columns. */
export declare const searchRows: <Row>(rows: readonly Row[], columns: readonly QueryColumn<Row>[], query: string) => Row[];
export declare const filterRows: <Row>(rows: readonly Row[], filters: readonly RecordFilter<Row>[], selection: FilterSelection) => Row[];
/** Stable sort. Empty and unreadable values stay last in both directions. */
export declare const sortRows: <Row>(rows: readonly Row[], column: QueryColumn<Row>, direction: SortDirection) => Row[];
export declare const queryRows: <Row>(rows: readonly Row[], options: {
    columns: readonly QueryColumn<Row>[];
    filters?: readonly RecordFilter<Row>[];
    search?: string;
    selection?: FilterSelection;
    sort?: SortState | null;
}) => Row[];
/** A new column starts ascending; the same column flips direction. */
export declare const toggleSort: (current: SortState | null, key: string) => SortState;
/** Ascending, then descending, then no sort at all. */
export declare const cycleSort: (current: SortState | null, key: string) => SortState | null;
