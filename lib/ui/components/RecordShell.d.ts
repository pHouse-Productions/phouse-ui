import type { ReactNode } from "react";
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
    /**
     * Stays in the footer with and without edits, such as a total. `save.summary`
     * replaces it while the save bar shows.
     */
    summary?: ReactNode;
};
/**
 * A `RecordDetailView` whose buttons come from one list of actions. `onBack` and
 * `onClose` run right away, so guard them where you guard your screen or panel.
 */
export declare const RecordShell: <Tab extends string = string>({ actions, dirty, busy: isBusy, dirtyMessage, confirmDiscard, onActionError, limits, save, summary, children, ...view }: RecordShellProps<Tab>) => import("react").JSX.Element;
