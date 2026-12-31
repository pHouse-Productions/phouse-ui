import { type ActionMenuProps } from "./ActionMenu.js";
import { type RecordAction } from "./recordActionModel.js";
export type RecordActionMenuProps = Omit<ActionMenuProps, "actions"> & {
    /** `menu` from `useRecordActions`. */
    actions: readonly RecordAction[];
    run: (action: RecordAction) => void;
    /** Turns every item off while this action runs. */
    pendingId?: string;
    busy?: boolean;
};
/** A record's other actions behind a "More" button. Draws nothing without any. */
export declare const RecordActionMenu: ({ actions, run, pendingId, busy, ...menu }: RecordActionMenuProps) => import("react").JSX.Element;
