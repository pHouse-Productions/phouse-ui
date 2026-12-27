import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { useHitlConfirm } from "../hooks/useHitlConfirm";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Checkbox } from "./Checkbox";
import { Collapsible } from "./Collapsible";
import { DialogPanel } from "./DialogPanel";

type ConfirmDialogBaseProps = SlotProps<"ConfirmDialog"> & {
  visible: boolean;
  onClose: () => void;
  /** The dialog stays open and busy until a returned promise settles. */
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: string;
  /** Extra context, such as the record or recipients affected. */
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Closes the phone keyboard on open. Turn it off to keep someone typing. */
  dismissKeyboardOnOpen?: boolean;
};

export type ConfirmDialogProps = ConfirmDialogBaseProps &
  (
    | { variant?: "default" | "destructive"; acknowledgement?: never }
    | {
        /** Human-in-the-loop: the red button unlocks after acknowledgement. */
        variant: "destructive-hitl";
        acknowledgement: string;
      }
  );

export const ConfirmDialog = (props: ConfirmDialogProps) => {
  const {
    visible,
    onClose,
    onConfirm,
    title,
    description,
    children,
    variant = "default",
    acknowledgement,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    dismissKeyboardOnOpen,
    styles: slotStyles,
    style,
  } = props;
  const { spacing } = useTheme();
  const styles = useStyles();
  const slot = useSlots("ConfirmDialog", slotStyles);
  const needsAcknowledgement = variant === "destructive-hitl";
  const hitl = useHitlConfirm({
    onConfirm,
    requiresAcknowledgement: needsAcknowledgement,
  });
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    // Every opening needs a fresh acknowledgement.
    if (visible) hitl.reset();
  }

  const confirm = async () => {
    if (await hitl.confirm()) onClose();
  };

  const hasBody = Boolean(children) || needsAcknowledgement || hitl.hasFailed;
  return (
    <DialogPanel
      visible={visible}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      busy={hitl.isPending}
      dismissKeyboardOnOpen={dismissKeyboardOnOpen}
      role="alertdialog"
      styles={{
        root: slot("root", undefined, style),
        backdrop: slot("backdrop"),
        header: slot("header"),
        title: slot("title"),
        description: slot("description"),
        body: slot("body"),
        footer: slot("footer"),
      }}
      footer={
        <>
          <Button
            variant="outline"
            onPress={onClose}
            disabled={hitl.isPending}
            style={slot("cancelButton")}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "default" ? "primary" : "danger"}
            onPress={() => void confirm()}
            disabled={!hitl.canConfirm && !hitl.isPending}
            loading={hitl.isPending}
            style={slot("confirmButton")}
            testID="confirm-action"
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {hasBody && (
        <View style={styles.body}>
          {children}
          {needsAcknowledgement && (
            <Checkbox
              tone="danger"
              label={acknowledgement ?? ""}
              checked={hitl.acknowledged}
              onCheckedChange={hitl.setAcknowledged}
              disabled={hitl.isPending}
              style={slot("acknowledgement")}
            />
          )}
          <Collapsible open={hitl.hasFailed} gap={spacing.lg} unmountOnCollapse>
            {hitl.hasFailed && (
              <Banner tone="danger" title="That did not go through">
                Check your connection and try again.
              </Banner>
            )}
          </Collapsible>
        </View>
      )}
    </DialogPanel>
  );
};

export type DoubleConfirmDialogProps = ConfirmDialogBaseProps & {
  acknowledgement: string;
};

/** Use for deletes, payments and anything sent outside the organization. */
export const DoubleConfirmDialog = (props: DoubleConfirmDialogProps) => (
  <ConfirmDialog {...props} variant="destructive-hitl" />
);

const useStyles = createThemedStyles(({ spacing }) => ({
  body: { gap: spacing.lg },
}));
