import { type RowProps } from "./recordRow.js";
/**
 * One record on a card: its title and status, then what it is about, then its
 * number, date and amount.
 */
export declare const RecordCard: <Row>({ row, columns, index, label, active, selected, slot, onPress, onToggle, rowActions, }: RowProps<Row>) => import("react").JSX.Element;
