"use client";
export const emptyCell = "–";
export const cellText = (column, row) => {
    if (column.format)
        return column.format(row);
    const value = column.value(row);
    if (value === null || value === undefined || value === "")
        return emptyCell;
    return value instanceof Date
        ? value.toISOString().slice(0, 10)
        : String(value);
};
export const getColumnKind = (column) => {
    if (column.kind)
        return column.kind;
    if (column.type === "date" || column.type === "number")
        return column.type;
    return column.mobile === "status" ? "status" : "text";
};
const isNumeric = (column) => {
    const kind = getColumnKind(column);
    return kind === "number" || kind === "money";
};
/** Digits that line up from row to row. */
export const isTabular = (column) => isNumeric(column) || getColumnKind(column) === "date";
export const alignmentOf = (column) => column.align ?? (isNumeric(column) ? "right" : "left");
/** The column that names a record. It is never hidden. */
export const getTitleColumn = (columns) => columns.find(({ mobile }) => mobile === "title") ?? columns[0];
