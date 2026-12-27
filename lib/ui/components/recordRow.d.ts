import type { ReactNode } from "react";
import { type ViewStyle } from "react-native";
import { type SlotResolver } from "../theme/slots.js";
import { type RecordColumn } from "./recordColumn.js";
import type { SortState } from "./recordQuery.js";
/** Bare words crash outside a `Text` on phones, so they get one. */
export declare const isWords: (node: ReactNode) => node is string | number;
export declare const HeaderCell: <Row>({ column, cell, sort, slot, onSort, }: {
    column: RecordColumn<Row>;
    cell: ViewStyle;
    sort: SortState | null;
    slot: SlotResolver<"RecordTable">;
    onSort: () => void;
}) => import("react").JSX.Element;
export type RowProps<Row> = {
    row: Row;
    columns: readonly RecordColumn<Row>[];
    index: number;
    label: string | undefined;
    active: boolean;
    selected: boolean;
    slot: SlotResolver<"RecordTable">;
    onPress?: (row: Row) => void;
    /** Ticks or unticks the row. Undefined when rows have no box. */
    onToggle?: () => void;
    rowActions?: (row: Row) => ReactNode;
};
/** Marks the open row for screen readers. */
export declare const currentRow: (active: boolean) => object;
export declare const TableRow: <Row>({ row, columns, index, label, active, selected, slot, onPress, onToggle, rowActions, rowActionsWidth, layoutOf, }: RowProps<Row> & {
    rowActionsWidth: number;
    layoutOf: (column: RecordColumn<Row>) => ViewStyle;
}) => import("react").JSX.Element;
/** Room that a row and its cells take besides their content, in any theme. */
export declare const useRowMetrics: (slot: SlotResolver<"RecordTable">) => {
    gap: number;
    padding: number;
    cellPadding: number;
};
