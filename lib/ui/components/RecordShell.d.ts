import { type UseRecordActionsOptions } from "../hooks/useRecordActions.js";
import { type RecordDetailViewProps } from "./RecordDetailView.js";
import { type RecordSaveBarProps } from "./RecordSaveBar.js";
export type RecordShellProps<Tab extends string = string> = Omit<RecordDetailViewProps<Tab>, "primaryAction" | "secondaryActions" | "overflowActions" | "footer"> & Omit<UseRecordActionsOptions, "onError"> & {
    /** Gets what an action threw or rejected with. */
    onActionError?: UseRecordActionsOptions["onError"];
    /**
     * Shows Save and Discard in the footer while `dirty`, in place of its actions. Leave
     * it out for a record nobody can edit here.
     */
    save?: Omit<RecordSaveBarProps, "dirty" | "busy" | "disabled">;
};
/**
 * A `RecordDetailView` whose buttons come from one list of actions. `onBack` and
 * `onClose` run right away, so guard them where you guard your screen or panel.
 */
export declare const RecordShell: <Tab extends string = string>({ actions, dirty, busy, dirtyMessage, confirmDiscard, onActionError, limits, save, children, ...view }: RecordShellProps<Tab>) => import("react").JSX.Element;
