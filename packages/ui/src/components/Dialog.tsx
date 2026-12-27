import { DialogPanel, type DialogPanelProps } from "./DialogPanel";
import { DiscardDialog } from "./DiscardDialog";
import { useDiscardGuard, type DiscardGuardProps } from "./useDiscardGuard";

export type DialogProps = DialogPanelProps & DiscardGuardProps;

export const Dialog = ({
  dirty,
  dirtyMessage,
  confirmDiscard,
  onClose,
  ...props
}: DialogProps) => {
  const { visible } = props;
  const guard = useDiscardGuard({ visible, onClose, dirty, confirmDiscard });
  return (
    <>
      <DialogPanel {...props} onClose={guard.requestClose} />
      <DiscardDialog {...guard.dialogProps} description={dirtyMessage} />
    </>
  );
};
