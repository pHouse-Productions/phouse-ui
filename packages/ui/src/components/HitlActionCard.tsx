import ArrowRight from "lucide-react-native/icons/arrow-right";
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import Pencil from "lucide-react-native/icons/pencil";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import { useRef, useState } from "react";
import { View } from "react-native";
import { useHitlConfirm } from "../hooks/useHitlConfirm";
import { describeError } from "../hooks/useLatestState";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { textSize } from "../tokens/scales";
import { getDensityScale } from "../tokens/density";
import type { StatusTone } from "../tokens/theme";
import {
  canDecide,
  needsNewProposal,
  toOutcome,
  type AiAction,
  type AiActionOutcome,
  type AiActionStatus,
  type HitlActionDiff,
  type HitlResultLink,
} from "./aiChatModel";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Checkbox } from "./Checkbox";
import { Collapsible } from "./Collapsible";
import { Heading, Text } from "./Text";

export type { HitlActionDiff, HitlResultLink };

const statusBadges: Record<
  AiActionStatus,
  { label: string; tone: StatusTone }
> = {
  pending: { label: "Needs approval", tone: "warning" },
  submitting: { label: "Working", tone: "neutral" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Canceled", tone: "neutral" },
  failed: { label: "Failed", tone: "danger" },
  expired: { label: "Expired", tone: "neutral" },
  conflict: { label: "Conflict", tone: "warning" },
  unknown: { label: "Outcome unknown", tone: "warning" },
};

export type HitlActionCardProps = SlotProps<"HitlActionCard"> & {
  /** With a `status`, you own the state. Without one, the card keeps it. */
  action: AiAction;
  /**
   * A rejected promise marks the action as failed and allows a retry. Resolve to
   * an outcome for anything else, such as `{ status: "unknown" }`.
   */
  onApprove: (
    action: AiAction,
    approval: { acknowledged: boolean },
  ) => void | AiActionOutcome | Promise<void | AiActionOutcome>;
  onReject?: (action: AiAction) => void | Promise<void>;
  /**
   * Adds a button that opens and closes the payload. It starts open, and closes
   * by itself once someone has decided.
   */
  collapseDetails?: boolean;
  diffs?: readonly HitlActionDiff[];
  onEdit?: () => void;
  editLabel?: string;
  warnings?: readonly string[];
  resultLink?: HitlResultLink;
  /** Set false for a failure that a second try cannot fix. */
  retryable?: boolean;
  /** What happened, shown once the action is settled. */
  outcomeDetail?: string;
  /** Wording of the button that turns the action down. Defaults to "Cancel". */
  dismissLabel?: string;
  /**
   * Asks the assistant for a new proposal. Its button shows when the action
   * expired, met a conflict, has an unknown outcome or cannot be retried.
   */
  onAskAgain?: (action: AiAction) => void;
  askAgainLabel?: string;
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
  diffs: propDiffs,
  onEdit,
  editLabel = "Edit in form",
  warnings: propWarnings,
  resultLink: propResultLink,
  retryable: propRetryable,
  outcomeDetail: propOutcomeDetail,
  dismissLabel = action.dismissLabel ?? "Cancel",
  onAskAgain,
  askAgainLabel = "Ask again",
  styles: slotStyles,
  style,
}: HitlActionCardProps) => {
  const { colors, density, spacing } = useTheme();
  const gap = getDensityScale(density).space(spacing.md);
  const styles = useStyles();
  const slot = useSlots("HitlActionCard", slotStyles);
  const isDestructive = action.risk === "destructive";
  const diffs = propDiffs ?? action.diffs ?? [];
  const warnings = propWarnings ?? action.warnings ?? [];
  const resultLink = propResultLink ?? action.resultLink;
  const hasPayload = Boolean(action.payload && action.payload.length > 0);
  const [own, setOwn] = useState<
    Pick<AiAction, "error" | "retryable" | "outcomeDetail"> & {
      status: AiActionStatus;
    }
  >({ status: "pending" });
  const isControlled = action.status !== undefined;
  const hitl = useHitlConfirm({
    requiresAcknowledgement: isDestructive,
    onConfirm: async () => {
      setOwn({ status: "submitting" });
      try {
        setOwn(
          toOutcome(
            await onApprove(action, { acknowledged: hitl.acknowledged }),
          ),
        );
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
    diffs,
    warnings,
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
  const settled = isControlled ? action : own;
  const { error } = settled;
  const retryable = propRetryable ?? settled.retryable ?? action.retryable;
  const outcomeDetail =
    propOutcomeDetail ?? settled.outcomeDetail ?? action.outcomeDetail;
  const badge = statusBadges[status];
  const isOpen = canDecide(status, retryable) || status === "submitting";
  const isStuck = needsNewProposal(status, retryable);
  const showsError = Boolean(error) && (canDecide(status) || isStuck);
  const showsOutcome =
    Boolean(outcomeDetail) && status !== "pending" && status !== "submitting";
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
        {warnings.length > 0 && (
          <HitlWarnings id={action.id} warnings={warnings} slot={slot} />
        )}
        {(hasPayload || diffs.length > 0) && (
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
              <View>
                {hasPayload && (
                  <View style={slot("payload", styles.payload)}>
                    {action.payload?.map(({ label, value }) => (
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
                )}
                {diffs.length > 0 && (
                  <HitlDiffs
                    id={action.id}
                    diffs={diffs}
                    topBorder={!hasPayload}
                    slot={slot}
                  />
                )}
              </View>
            </Collapsible>
          </View>
        )}
        <Collapsible open={showsOutcome} gap={gap} unmountOnCollapse>
          {showsOutcome && (
            <Text
              variant="label"
              tone="muted"
              role="status"
              style={slot("outcomeDetail")}
              testID={`outcome-${action.id}`}
            >
              {outcomeDetail}
            </Text>
          )}
        </Collapsible>
        <Collapsible open={showsError} gap={gap} unmountOnCollapse>
          {showsError && (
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
              {onEdit && (
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={Pencil}
                  onPress={onEdit}
                  disabled={isBusy}
                  style={slot("editButton", styles.editButton)}
                  testID={`edit-${action.id}`}
                >
                  {editLabel}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onPress={() => void reject()}
                disabled={isBusy}
                style={slot("cancelButton")}
                testID={`reject-${action.id}`}
              >
                {dismissLabel}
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
        <Collapsible
          open={isStuck && Boolean(onAskAgain)}
          gap={gap}
          unmountOnCollapse
        >
          {isStuck && onAskAgain && (
            <View style={slot("actions", styles.actions)}>
              <Button
                size="sm"
                variant="outline"
                onPress={() => onAskAgain(action)}
                style={slot("askAgainButton")}
                testID={`ask-again-${action.id}`}
              >
                {askAgainLabel}
              </Button>
            </View>
          )}
        </Collapsible>
        <Collapsible
          open={status === "approved" && Boolean(resultLink)}
          gap={gap}
          unmountOnCollapse
        >
          {status === "approved" && resultLink && (
            <View style={slot("resultLink", styles.resultLink)}>
              <Button
                size="sm"
                variant="outline"
                rightIcon={ArrowUpRight}
                href={resultLink.href}
                onPress={resultLink.onPress}
                testID={`result-link-${action.id}`}
              >
                {resultLink.label}
              </Button>
            </View>
          )}
        </Collapsible>
      </View>
    </View>
  );
};

const HitlDiffs = ({
  id,
  diffs,
  topBorder,
  slot,
}: {
  id: string;
  diffs: readonly HitlActionDiff[];
  topBorder: boolean;
  slot: SlotResolver<"HitlActionCard">;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View
      style={slot("diffs", topBorder ? styles.payload : undefined)}
      testID={`diffs-${id}`}
    >
      {diffs.map(({ label, before, after }, i) => (
        <View
          key={`${i}-${label}`}
          style={slot("payloadRow", styles.payloadRow)}
        >
          <Text
            variant="label"
            tone="muted"
            style={slot("payloadLabel", styles.payloadLabel)}
          >
            {label}
          </Text>
          <View style={styles.diffValues}>
            {before !== undefined && (
              <Text
                variant="label"
                tabular
                tone={after === undefined ? "danger" : "muted"}
                style={styles.diffBefore}
              >
                {before}
              </Text>
            )}
            {before !== undefined && after !== undefined && (
              <ArrowRight size={12} color={colors.textSubtle} strokeWidth={2} />
            )}
            {after !== undefined && (
              <Text
                variant="label"
                tabular
                tone={before === undefined ? "success" : "default"}
                style={styles.diffAfter}
              >
                {after}
              </Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );
};

const HitlWarnings = ({
  id,
  warnings,
  slot,
}: {
  id: string;
  warnings: readonly string[];
  slot: SlotResolver<"HitlActionCard">;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={slot("warnings", styles.warnings)} testID={`warnings-${id}`}>
      {warnings.map((warning, i) => (
        <View key={`${i}-${warning}`} style={styles.warningRow}>
          <TriangleAlert size={14} color={colors.warningText} strokeWidth={2} />
          <Text variant="caption" tone="warning" style={styles.warningText}>
            {warning}
          </Text>
        </View>
      ))}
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
      diffValues: {
        alignItems: "center",
        flex: 1,
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.xs,
        justifyContent: "flex-end",
      },
      diffBefore: { textDecorationLine: "line-through" },
      diffAfter: { fontWeight: "600" },
      warnings: { gap: spacing.xs },
      warningRow: {
        alignItems: "flex-start",
        backgroundColor: colors.warningSoft,
        borderRadius: radii.md,
        flexDirection: "row",
        gap: spacing.sm,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
      },
      warningText: { flex: 1, fontWeight: "500" },
      error: { flexDirection: "row", gap: spacing.sm },
      errorText: { flex: 1 },
      actions: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
        justifyContent: "flex-end",
      },
      editButton: { marginRight: "auto" },
      resultLink: { flexDirection: "row", justifyContent: "flex-start" },
    };
  },
);
