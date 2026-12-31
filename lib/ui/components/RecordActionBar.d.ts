import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import type { RecordAction } from "./recordActionModel.js";
export type RecordActionBarProps = SlotProps<"RecordActionBar"> & {
    /** `footer` stacks full-width buttons on phones. `bar` wraps small ones. */
    placement: "bar" | "footer";
    /** `footer` or `bar` from `useRecordActions`. */
    actions: readonly RecordAction[];
    run: (action: RecordAction) => void;
    /** Shows a spinner on this action and turns the others off. */
    pendingId?: string;
    busy?: boolean;
    /** Before the footer's buttons, such as a total. The `bar` does not show it. */
    summary?: ReactNode;
    testID?: string;
};
/** A record's visible actions, with the reason beside each one that cannot run. */
export declare const RecordActionBar: ({ placement, actions, run, pendingId, busy, summary, testID, styles: slotStyles, style, }: RecordActionBarProps) => import("react").JSX.Element | null;
