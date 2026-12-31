import type { ReactNode } from "react";
import {
  useRecordActions,
  type UseRecordActionsOptions,
} from "../hooks/useRecordActions";
import { RecordActionBar } from "./RecordActionBar";
import { toRecordMenuItem } from "./recordActionModel";
import {
  RecordDetailView,
  type RecordDetailViewProps,
} from "./RecordDetailView";
import { RecordSaveBar, type RecordSaveBarProps } from "./RecordSaveBar";
import { hasContent } from "./summaryContent";

export type RecordShellProps<Tab extends string = string> = Omit<
  RecordDetailViewProps<Tab>,
  "primaryAction" | "secondaryActions" | "overflowActions" | "footer"
> &
  Omit<UseRecordActionsOptions, "onError"> & {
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
export const RecordShell = <Tab extends string = string>({
  actions,
  dirty = false,
  busy: isBusy = false,
  dirtyMessage,
  confirmDiscard,
  onActionError,
  limits,
  save,
  summary,
  children,
  ...view
}: RecordShellProps<Tab>) => {
  // No action may run during either save.
  const busy = isBusy || save?.secondarySave?.busy === true;
  const { footer, bar, menu, run, pendingId, discardDialog } = useRecordActions(
    {
      actions,
      dirty,
      busy,
      dirtyMessage,
      confirmDiscard,
      onError: onActionError,
      limits,
    },
  );
  const shared = { run, pendingId, busy };
  const saveBar = dirty && save && (
    <RecordSaveBar
      {...save}
      summary={save.summary ?? summary}
      dirty
      busy={isBusy}
      disabled={pendingId !== undefined}
    />
  );
  return (
    <>
      <RecordDetailView<Tab>
        {...view}
        overflowActions={menu.map((action) =>
          toRecordMenuItem(action, run, busy || pendingId !== undefined),
        )}
        footer={
          saveBar ||
          ((footer.length > 0 || hasContent(summary)) && (
            <RecordActionBar
              placement="footer"
              actions={footer}
              summary={summary}
              {...shared}
            />
          ))
        }
      >
        {(bar.length > 0 || Boolean(children)) && (
          // Always the same shape, so `children` keep their state when the bar goes.
          <>
            {bar.length > 0 && (
              <RecordActionBar placement="bar" actions={bar} {...shared} />
            )}
            {children}
          </>
        )}
      </RecordDetailView>
      {discardDialog}
    </>
  );
};
