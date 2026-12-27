import { ConfirmDialog } from "./ConfirmDialog";

/** The question a panel with unsaved changes asks before it closes. */
export const DiscardDialog = ({
  visible,
  onLeave,
  onStay,
  description = "What you changed here is not saved yet.",
}: {
  visible: boolean;
  onLeave: () => void;
  onStay: () => void;
  description?: string;
}) => (
  <ConfirmDialog
    visible={visible}
    onClose={onStay}
    onConfirm={onLeave}
    variant="destructive"
    title="Discard your changes?"
    description={description}
    confirmLabel="Discard"
    cancelLabel="Keep editing"
  />
);
