import type { ReactNode } from "react";
import type { QueryColumn } from "./recordQuery";

/** What a column holds. It decides the narrowest the column can get. */
export type RecordColumnKind = "text" | "date" | "number" | "money" | "status";

export type RecordColumn<Row> = QueryColumn<Row> & {
  header: string;
  /**
   * Custom content, such as a `Badge` or a red date. Tables and phone cards both
   * use it. Defaults to the formatted value.
   */
  render?: (row: Row) => ReactNode;
  /** Other content for cards, which use smaller text. Defaults to `render`. */
  renderMobile?: (row: Row) => ReactNode;
  sortable?: boolean;
  /** Numbers align right by default. */
  align?: "left" | "right";
  /**
   * Sets the narrowest width. Defaults to `date` or `number` from `type`, to
   * `status` with `mobile: "status"`, and otherwise to `text`.
   */
  kind?: RecordColumnKind;
  /** Exact width in pixels. Columns without one share the rest by `flex`. */
  width?: number;
  flex?: number;
  /** Never narrower than this. Defaults to what `kind` and the header need. */
  minWidth?: number;
  /**
   * How plain text looks in the table. The first column and the title are
   * `strong` by default, and the others `muted`.
   */
  emphasis?: "strong" | "default" | "muted";
  /**
   * Where the value goes on a card. `title` and `status` share the first line.
   * `subtitle` values make the second. `meta` values start the third, and
   * `value` ends it.
   */
  mobile?: "title" | "value" | "subtitle" | "status" | "meta" | "hidden";
  /**
   * Label before a value on a card. Without it, `meta` values show the header.
   * Pass "" when the value explains itself.
   */
  mobileLabel?: string;
  /** Set false to keep the column out of the "Columns" list. */
  hideable?: boolean;
  /** Starts hidden. People can turn it on under "Columns". */
  defaultHidden?: boolean;
};

export const emptyCell = "–";

export const cellText = <Row>(column: RecordColumn<Row>, row: Row): string => {
  if (column.format) return column.format(row);
  const value = column.value(row);
  if (value === null || value === undefined || value === "") return emptyCell;
  return value instanceof Date
    ? value.toISOString().slice(0, 10)
    : String(value);
};

export const getColumnKind = <Row>(
  column: RecordColumn<Row>,
): RecordColumnKind => {
  if (column.kind) return column.kind;
  if (column.type === "date" || column.type === "number") return column.type;
  return column.mobile === "status" ? "status" : "text";
};

const isNumeric = <Row>(column: RecordColumn<Row>): boolean => {
  const kind = getColumnKind(column);
  return kind === "number" || kind === "money";
};

/** Digits that line up from row to row. */
export const isTabular = <Row>(column: RecordColumn<Row>): boolean =>
  isNumeric(column) || getColumnKind(column) === "date";

export const alignmentOf = <Row>(column: RecordColumn<Row>) =>
  column.align ?? (isNumeric(column) ? "right" : "left");

/** The column that names a record. It is never hidden. */
export const getTitleColumn = <Row>(
  columns: readonly RecordColumn<Row>[],
): RecordColumn<Row> | undefined =>
  columns.find(({ mobile }) => mobile === "title") ?? columns[0];
