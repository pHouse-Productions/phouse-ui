import CircleAlert from "lucide-react-native/icons/circle-alert";
import { useRef, useState } from "react";
import { View } from "react-native";
import { useHitlConfirm } from "../hooks/useHitlConfirm";
import { describeError } from "../hooks/useLatestState";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { textSize } from "../tokens/scales";
import { getDensityScale } from "../tokens/density";
import type { StatusTone } from "../tokens/theme";
import { canDecide, type AiAction, type AiActionStatus } from "./aiChatModel";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Checkbox } from "./Checkbox";
import { Collapsible } from "./Collapsible";
import { Heading, Text } from "./Text";

const statusBadges: Record<
  AiActionStatus,
  { label: string; tone: StatusTone }
> = {
  pending: { label: "Needs approval", tone: "warning" },
  submitting: { label: "Working", tone: "neutral" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Canceled", tone: "neutral" },
  failed: { label: "Failed", tone: "danger" },
};

export type HitlActionCardProps = SlotProps<"HitlActionCard"> & {
  /** With a `status`, you own the state. Without one, the card keeps it. */
  action: AiAction;
  /** A rejected promise marks the action as failed and allows a retry. */
  onApprove: (
    action: AiAction,
    approval: { acknowledged: boolean },
  ) => void | Promise<void>;
  onReject?: (action: AiAction) => void | Promise<void>;
  /**
   * Adds a button that opens and closes the payload. It starts open, and closes
   * by itself once someone has decided.
   */
  collapseDetails?: boolean;
};

/**
 * An action an assistant proposes, for a person to approve or cancel. A
 * destructive one stays locked until they tick its acknowledgement.
 */
export const HitlActionCard = ({
  action,
  onApprove,
  onReject,
  collapseDetails = false,
  styles: slotStyles,
  style,
}: HitlActionCardProps) => {
  const { colors, density, spacing } = useTheme();
  const gap = getDensityScale(density).space(spacing.md);
  const styles = useStyles();
  const slot = useSlots("HitlActionCard", slotStyles);
  const isDestructive = action.risk === "destructive";
  const [own, setOwn] = useState<{ status: AiActionStatus; error?: string }>({
    status: "pending",
  });
  const isControlled = action.status !== undefined;
  const hitl = useHitlConfirm({
    requiresAcknowledgement: isDestructive,
    onConfirm: async () => {
      setOwn({ status: "submitting" });
      try {
        await onApprove(action, { acknowledged: hitl.acknowledged });
        setOwn({ status: "approved" });
      } catch (reason) {
        setOwn({
          status: "failed",
          error: describeError(reason, "That did not go through. Try again."),
        });
        throw reason;
      }
    },
  });
  // A tick only counts for the exact action it was given to.
  const subject = JSON.stringify([
    action.id,
    action.title,
    action.description,
    action.payload,
    action.risk,
    action.acknowledgement,
  ]);
  const [tickedSubject, setTickedSubject] = useState(subject);
  if (subject !== tickedSubject) {
    setTickedSubject(subject);
    hitl.reset();
  }
  const rejecting = useRef(false);
  const reject = async () => {
    // A second tap can land before the buttons turn off.
    if (rejecting.current) return;
    rejecting.current = true;
    const before = own.status;
    setOwn({ status: "submitting" });
    try {
      await onReject?.(action);
      setOwn({ status: "rejected" });
    } catch (reason) {
      setOwn({
        status: before,
        error: describeError(reason, "That was not canceled. Try again."),
      });
    } finally {
      rejecting.current = false;
    }
  };

  const status = action.status ?? own.status;
  const error = isControlled ? action.error : own.error;
  const badge = statusBadges[status];
  const isOpen = canDecide(status) || status === "submitting";
  const [chosen, setChosen] = useState<boolean | null>(null);
  const showsDetails = !collapseDetails || (chosen ?? isOpen);
  const isBusy = status === "submitting" || hitl.isPending;
  const confirmLabel =
    action.confirmLabel ?? (isDestructive ? "Confirm" : "Approve");

  return (
    <View
      role="group"
      aria-label={action.title}
      testID={`action-${action.id}`}
      style={slot(
        ["root", action.risk],
        [styles.card, isDestructive && styles.cardDestructive],
        style,
      )}
    >
      <View
        style={slot("header", [
          styles.header,
          isDestructive && styles.headerDestructive,
        ])}
      >
        <Heading
          level={3}
          style={slot("title", [
            styles.title,
            isDestructive && { color: colors.dangerText },
          ])}
        >
          {action.title}
        </Heading>
        <Badge
          size="sm"
          dot
          tone={status === "pending" && isDestructive ? "danger" : badge.tone}
        >
          {badge.label}
        </Badge>
      </View>
      <View style={styles.body}>
        {action.description && (
          <Text style={slot("description", styles.description)}>
            {action.description}
          </Text>
        )}
        {action.payload && action.payload.length > 0 && (
          <View>
            {collapseDetails && (
              <Button
                size="sm"
                variant="ghost"
                aria-expanded={showsDetails}
                onPress={() => setChosen(!showsDetails)}
                style={styles.detailsButton}
                testID={`details-${action.id}`}
              >
                {showsDetails ? "Hide details" : "Show details"}
              </Button>
            )}
            <Collapsible open={showsDetails}>
              <View style={slot("payload", styles.payload)}>
                {action.payload.map(({ label, value }) => (
                  <View
                    key={label}
                    style={slot("payloadRow", styles.payloadRow)}
                  >
                    <Text
                      variant="label"
                      tone="muted"
                      style={slot("payloadLabel", styles.payloadLabel)}
                    >
                      {label}
                    </Text>
                    <Text
                      variant="label"
                      tabular
                      style={slot("payloadValue", styles.payloadValue)}
                    >
                      {value}
                    </Text>
                  </View>
                ))}
              </View>
            </Collapsible>
          </View>
        )}
        <Collapsible
          open={Boolean(error) && canDecide(status)}
          gap={gap}
          unmountOnCollapse
        >
          {error && canDecide(status) && (
            <View role="alert" style={styles.error}>
              <CircleAlert
                size={16}
                color={colors.dangerText}
                strokeWidth={2}
              />
              <Text variant="label" tone="danger" style={styles.errorText}>
                {error}
              </Text>
            </View>
          )}
        </Collapsible>
        <Collapsible open={isDestructive && isOpen} gap={gap} unmountOnCollapse>
          {isDestructive && isOpen && (
            <Checkbox
              tone="danger"
              label={
                action.acknowledgement ??
                "I checked the details. This cannot be undone."
              }
              checked={hitl.acknowledged}
              onCheckedChange={hitl.setAcknowledged}
              disabled={isBusy}
              style={slot("acknowledgement")}
              testID={`acknowledge-${action.id}`}
            />
          )}
        </Collapsible>
        <Collapsible open={isOpen} gap={gap} unmountOnCollapse>
          {isOpen && (
            <View style={slot("actions", styles.actions)}>
              <Button
                size="sm"
                variant="outline"
                onPress={() => void reject()}
                disabled={isBusy}
                style={slot("cancelButton")}
                testID={`reject-${action.id}`}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant={isDestructive ? "danger" : "primary"}
                onPress={() => void hitl.confirm()}
                loading={hitl.isPending}
                disabled={!hitl.isPending && (isBusy || !hitl.canConfirm)}
                style={slot("confirmButton")}
                testID={`approve-${action.id}`}
              >
                {status === "failed" ? `Retry: ${confirmLabel}` : confirmLabel}
              </Button>
            </View>
          )}
        </Collapsible>
      </View>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
    const { space } = getDensityScale(density);
    const edge = space(spacing.lg);
    return {
      card: {
        alignSelf: "stretch",
        backgroundColor: colors.surface,
        borderColor: colors.borderStrong,
        borderRadius: radii.lg,
        borderWidth: borders.width,
        overflow: "hidden",
      },
      cardDestructive: { borderColor: colors.danger },
      header: {
        alignItems: "flex-start",
        columnGap: spacing.md,
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        paddingHorizontal: edge,
        paddingTop: space(spacing.md),
        rowGap: spacing.xs,
      },
      headerDestructive: {
        backgroundColor: colors.dangerSoft,
        borderBottomColor: colors.danger,
        borderBottomWidth: borders.width,
        paddingBottom: space(spacing.md),
      },
      title: { flexGrow: 1, flexShrink: 1, ...textSize(typography.control) },
      body: {
        gap: space(spacing.md),
        paddingBottom: edge,
        paddingHorizontal: edge,
        paddingTop: space(spacing.sm),
      },
      description: textSize(typography.control),
      detailsButton: { alignSelf: "flex-start", marginLeft: -spacing.sm },
      payload: { borderTopColor: colors.border, borderTopWidth: borders.width },
      payloadRow: {
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
        flexDirection: "row",
        gap: spacing.md,
        justifyContent: "space-between",
        paddingVertical: space(spacing.sm),
      },
      payloadLabel: { flexShrink: 0, fontWeight: "400" },
      payloadValue: { flex: 1, textAlign: "right" },
      error: { flexDirection: "row", gap: spacing.sm },
      errorText: { flex: 1 },
      actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
        justifyContent: "flex-end",
      },
    };
  },
);
