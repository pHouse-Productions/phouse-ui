import { type RecordColumn } from "./recordColumn.js";
/** The narrowest each kind of column gets. Text beyond it is cut off. */
export declare const columnFloors: {
    readonly title: 200;
    readonly text: 120;
    readonly number: 120;
    readonly money: 136;
    readonly date: 116;
    readonly status: 120;
};
/**
 * The narrowest a column can get before the table scrolls sideways instead. An
 * exact `width` wins, then `minWidth`. A column without either can always show its
 * header and what its kind usually holds.
 */
export declare const getColumnFloor: <Row>(column: RecordColumn<Row>, { rows, isTitle }: {
    rows?: readonly Row[];
    isTitle?: boolean;
}) => number;
export type TableLayout = {
    /** Style values for each column key. Header and rows share them. */
    columns: ReadonlyMap<string, {
        floor: number;
        flex: number | null;
    }>;
    /** The table scrolls sideways in anything narrower. */
    minWidth: number;
};
/**
 * Every row gets the same shares and floors, so columns line up without being
 * measured, and no column can be squeezed until its text covers the next one.
 */
export declare const getTableLayout: <Row>({ columns, rows, gap, padding, cellPadding, extras, indent, }: {
    columns: readonly RecordColumn<Row>[];
    rows: readonly Row[];
    gap: number;
    /** Left and right padding of a row together. */
    padding: number;
    /** What a theme adds around the text of each cell. */
    cellPadding?: number;
    /** Widths of what is not a column: the select box and the row's actions. */
    extras?: readonly number[];
    /** The deepest indent in front of a title. */
    indent?: number;
}) => TableLayout;
