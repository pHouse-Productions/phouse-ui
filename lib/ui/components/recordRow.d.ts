import type { ReactNode } from "react";
import { type GestureResponderEvent, type ViewStyle } from "react-native";
import { useInteraction } from "../platform/useInteraction.js";
import { type SlotResolver } from "../theme/slots.js";
import { type RecordColumn } from "./recordColumn.js";
import type { SortState } from "./recordQuery.js";
import { type RowNavigation } from "./useRowNavigation.js";
/** How far each level of `getRowDepth` moves the first cell to the right. */
export declare const indentStep = 20;
/** The room a row's box takes. Its press area reaches further on phones. */
export declare const getSelectWidth: (touch: boolean) => 28 | 32;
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
    /** Makes the part that opens the row a real link. Web only. */
    href?: string;
    /** How far the row sits under its parent. 0 for a row of its own. */
    depth: number;
    /** Ticks or unticks the row. Undefined when rows have no box. */
    onToggle?: () => void;
    rowActions?: (row: Row) => ReactNode;
    navigation: RowNavigation;
};
/** Lets a row that nothing opens take the focus, so the arrow keys work there too. */
export declare const getRowFocus: ({ hasKeys, isTabStop }: RowNavigation, { onFocus, onBlur }: ReturnType<typeof useInteraction>["interactionProps"]) => false | {
    tabIndex: 0 | -1;
    onFocus: (event: {
        target: unknown;
        currentTarget: unknown;
    }) => void;
    onBlur: () => void;
};
/**
 * What a press on a row does, or undefined when nothing opens it. A link leaves
 * modified clicks to the browser, and every click when there is no `onPress`.
 */
export declare const getOpener: <Row>({ row, href, onPress, }: Pick<RowProps<Row>, "row" | "href" | "onPress">) => {
    onPress: () => void;
    href?: undefined;
    role?: undefined;
} | {
    href: string;
    role: "link";
    onPress: (event: GestureResponderEvent) => void;
} | undefined;
/** Marks the open row for screen readers. */
export declare const currentRow: (active: boolean) => object;
export declare const TableRow: <Row>({ row, columns, index, label, active, selected, slot, onPress, href, depth, onToggle, rowActions, rowActionsWidth, layoutOf, endsFrame, navigation, }: RowProps<Row> & {
    rowActionsWidth: number;
    /** Nothing comes after it, so its fill follows the frame's round corners. */
    endsFrame?: boolean;
    layoutOf: (column: RecordColumn<Row>) => ViewStyle;
}) => import("react").JSX.Element;
/** One total. Bare words and numbers line up with the digits above them. */
export declare const TotalText: ({ children, slot, }: {
    children: ReactNode;
    slot: SlotResolver<"RecordTable">;
}) => bigint | boolean | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | import("react").JSX.Element | null | undefined;
/** The totals, under the columns they add up. */
export declare const SummaryRow: <Row>({ columns, values, slot, hasSelect, rowActionsWidth, layoutOf, endsFrame, }: {
    columns: readonly RecordColumn<Row>[];
    values: Readonly<Record<string, ReactNode>>;
    slot: SlotResolver<"RecordTable">;
    hasSelect: boolean;
    /** Null when rows have no actions. */
    rowActionsWidth: number | null;
    /** Nothing comes after it, so its fill follows the frame's round corners. */
    endsFrame?: boolean;
    layoutOf: (column: RecordColumn<Row>) => ViewStyle;
}) => import("react").JSX.Element;
/** Room that a row and its cells take besides their content, in any theme. */
export declare const useRowMetrics: (slot: SlotResolver<"RecordTable">) => {
    gap: number;
    padding: number;
    cellPadding: number;
};
