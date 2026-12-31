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
  };

/**
 * A `RecordDetailView` whose buttons come from one list of actions. `onBack` and
 * `onClose` run right away, so guard them where you guard your screen or panel.
 */
export const RecordShell = <Tab extends string = string>({
  actions,
  dirty = false,
  busy = false,
  dirtyMessage,
  confirmDiscard,
  onActionError,
  limits,
  save,
  children,
  ...view
}: RecordShellProps<Tab>) => {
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
      dirty
      busy={busy}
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
          (footer.length > 0 && (
            <RecordActionBar placement="footer" actions={footer} {...shared} />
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
