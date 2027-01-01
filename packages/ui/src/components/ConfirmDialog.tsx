import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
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
  /**
   * The dialog stays open and busy until a returned promise settles, and closes when it
   * went through. With `loading` or `error`, a handler that returns nothing leaves the
   * dialog open, and you close it.
   */
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: string;
  /** Extra context, such as the record or recipients affected. */
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /**
   * Keeps the confirm button off until your own conditions are met, such as a reason
   * being filled in. An acknowledgement still has to be ticked too.
   */
  confirmDisabled?: boolean;
  /** Your own request is running, such as a mutation's `isPending`. */
  loading?: boolean;
  /**
   * Why it did not go through, in words for people. With `null` nothing went wrong. It
   * replaces the dialog's own message, so clear it when they try again.
   */
  error?: string | null;
  /**
   * Turns what `onConfirm` threw into words for people. Without it, or without an
   * answer, the message asks to check the connection.
   */
  formatError?: (error: unknown) => string | undefined;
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
    confirmDisabled = false,
    loading,
    error,
    formatError,
    dismissKeyboardOnOpen,
    styles: slotStyles,
    style,
  } = props;
  const { spacing } = useTheme();
  const styles = useStyles();
  const slot = useSlots("ConfirmDialog", slotStyles);
  const needsAcknowledgement = variant === "destructive-hitl";
  const isControlled = loading !== undefined || error !== undefined;
  const returnedPromise = useRef(false);
  const hitl = useHitlConfirm({
    onConfirm: () => {
      const result = onConfirm();
      returnedPromise.current = result instanceof Promise;
      return result;
    },
    requiresAcknowledgement: needsAcknowledgement,
  });
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    // Every opening needs a fresh acknowledgement.
    if (visible) hitl.reset();
  }

  // An `error` that arrives with the promise needs a render to get here.
  const [isSettled, setSettled] = useState(false);
  const closeAfterSuccess = useEffectEvent(() => {
    setSettled(false);
    if (!error) onClose();
  });
  useEffect(() => {
    if (isSettled) closeAfterSuccess();
  }, [isSettled]);

  const confirm = async () => {
    if (!(await hitl.confirm())) return;
    if (!isControlled) return onClose();
    if (returnedPromise.current) return setSettled(true);
    // The request only started, so the tick they gave still counts.
    if (needsAcknowledgement) hitl.setAcknowledged(true);
  };

  const isBusy = hitl.isPending || loading === true;
  const problem =
    error !== undefined
      ? error || null
      : hitl.hasFailed
        ? formatError?.(hitl.error)?.trim() ||
          "Check your connection and try again."
        : null;
  const hasBody = Boolean(children) || needsAcknowledgement || problem !== null;
  return (
    <DialogPanel
      visible={visible}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      busy={isBusy}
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
            onPress={() => onClose()}
            disabled={isBusy}
            style={slot("cancelButton")}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "default" ? "primary" : "danger"}
            onPress={() => void confirm()}
            disabled={(confirmDisabled || !hitl.canConfirm) && !isBusy}
            loading={isBusy}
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
              disabled={isBusy}
              style={slot("acknowledgement")}
            />
          )}
          <Collapsible
            open={problem !== null}
            gap={spacing.lg}
            unmountOnCollapse
          >
            {problem !== null && (
              <Banner tone="danger" title="That did not go through">
                {problem}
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
