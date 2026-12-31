import { ActionMenu, type ActionMenuProps } from "./ActionMenu";
import { toRecordMenuItem, type RecordAction } from "./recordActionModel";

export type RecordActionMenuProps = Omit<ActionMenuProps, "actions"> & {
  /** `menu` from `useRecordActions`. */
  actions: readonly RecordAction[];
  run: (action: RecordAction) => void;
  /** Turns every item off while this action runs. */
  pendingId?: string;
  busy?: boolean;
};

/** A record's other actions behind a "More" button. Draws nothing without any. */
export const RecordActionMenu = ({
  actions,
  run,
  pendingId,
  busy = false,
  ...menu
}: RecordActionMenuProps) => (
  <ActionMenu
    {...menu}
    actions={actions.map((action) =>
      toRecordMenuItem(action, run, busy || pendingId !== undefined),
    )}
  />
);
