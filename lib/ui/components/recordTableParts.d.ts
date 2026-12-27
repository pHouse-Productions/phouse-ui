import type { RowSelection } from "../hooks/useRowSelection.js";
import { type SlotResolver } from "../theme/slots.js";
import { type MenuAction } from "./actionModel.js";
import { type RecordNoun } from "./recordNoun.js";
/** Something to do with every ticked row. */
export type RecordBulkAction = Omit<MenuAction, "onPress" | "description" | "shortcut"> & {
    /** Gets the ids of the ticked rows. */
    onPress: (ids: string[]) => void;
    /**
     * `accent` fills the button in the accent color, for the one people mostly came for.
     * `danger` is red and goes last, like `destructive`.
     */
    tone?: "default" | "accent" | "danger";
    loading?: boolean;
};
/** A checkbox without words, for a table row. It looks like `Checkbox`. */
export declare const SelectBox: ({ checked, label, slot, inCard, onToggle, testID, }: {
    checked: boolean | "mixed";
    label: string;
    slot: SlotResolver<"RecordTable">;
    /** Lines the box up with the edge of a card's padding. */
    inCard?: boolean;
    onToggle: () => void;
    testID: string;
}) => import("react").JSX.Element;
/**
 * The bar for ticked rows. A browser keeps it in view with `sticky`. Phones have
 * no such thing, so there it floats over the bottom edge of the screen.
 */
export declare const BulkBar: ({ visible, ...props }: Parameters<typeof BulkActions>[0] & {
    visible: boolean;
}) => import("react").JSX.Element;
/** How many rows are ticked, and what to do with them. */
declare const BulkActions: ({ selection, actions, noun, slot, }: {
    selection: RowSelection;
    noun?: RecordNoun;
    actions: readonly RecordBulkAction[];
    slot: SlotResolver<"RecordTable">;
}) => import("react").JSX.Element;
export {};
