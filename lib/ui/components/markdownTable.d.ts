import { type MarkdownAlign, type MarkdownTable } from "./markdownModel.js";
/** One cell under the header, as `renderTableCell` gets it. */
export type MarkdownTableCell = {
    /** Its words, without marks. */
    text: string;
    /** Counts from 0, without the header. */
    row: number;
    column: number;
    /** The words at the top of its column. */
    header: string;
    align: MarkdownAlign;
};
/** How wide a piece of text gets, as far as its style tells. */
export type TextMetrics = {
    fontSize: number;
    letterSpacing?: number;
    isMono?: boolean;
    isBold?: boolean;
    isUppercase?: boolean;
};
/**
 * Which columns hold only figures, such as money, percentages, hours or counts. Empty
 * cells and dashes do not count, and a column with nothing else is not one.
 */
export declare const getNumericColumns: ({ header, rows, }: Pick<MarkdownTable, "header" | "rows">) => boolean[];
export type MarkdownTableLayout = {
    /** `min` shows the longest word. `natural` needs no second line. */
    columns: {
        min: number;
        natural: number;
    }[];
    /** The table wraps down to this width, and scrolls sideways in anything narrower. */
    minWidth: number;
};
/**
 * How narrow and how wide each column wants to be. Columns wrap between words first, and
 * the table only scrolls when its longest words do not fit side by side.
 */
export declare const getMarkdownTableLayout: ({ table: { header, rows }, numeric, isOwnCell, headerText, cellText, numberText, cellPadding, frame, }: {
    table: Pick<MarkdownTable, "header" | "rows">;
    numeric: readonly boolean[];
    /** Whether the app draws this cell. It then never wraps. */
    isOwnCell?: (row: number, column: number) => boolean;
    headerText: TextMetrics;
    cellText: TextMetrics;
    /** For columns of figures, which can have a font of their own. */
    numberText?: TextMetrics;
    /** Left and right together. */
    cellPadding: number;
    /** The left and right edge of the table together. */
    frame: number;
}) => MarkdownTableLayout;
