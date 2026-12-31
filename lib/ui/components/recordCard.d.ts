import { type ReactNode } from "react";
import type { SlotResolver } from "../theme/slots.js";
import { type RecordColumn } from "./recordColumn.js";
import { type RowProps } from "./recordRow.js";
type Slot = SlotResolver<"RecordTable">;
/**
 * One record on a card: its title and status, then what it is about, then its
 * number, date and amount.
 */
export declare const RecordCard: <Row>({ row, columns, index, label, active, selected, slot, onPress, href, depth, onToggle, rowActions, rowActionsPlacement, navigation, }: RowProps<Row> & {
    rowActionsPlacement: "corner" | "inline";
}) => import("react").JSX.Element;
/** The totals on a card of their own, each with its column's name. */
export declare const SummaryCard: <Row>({ columns, values, slot, }: {
    columns: readonly RecordColumn<Row>[];
    values: Readonly<Record<string, ReactNode>>;
    slot: Slot;
}) => import("react").JSX.Element;
export {};
