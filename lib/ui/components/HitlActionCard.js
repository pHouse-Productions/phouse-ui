"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import { useRef, useState } from "react";
import { View } from "react-native";
import { useHitlConfirm } from "../hooks/useHitlConfirm.js";
import { describeError } from "../hooks/useLatestState.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { textSize } from "../tokens/scales.js";
import { getDensityScale } from "../tokens/density.js";
import { canDecide } from "./aiChatModel.js";
import { Badge } from "./Badge.js";
import { Button } from "./Button.js";
import { Checkbox } from "./Checkbox.js";
import { Collapsible } from "./Collapsible.js";
import { Heading, Text } from "./Text.js";
const statusBadges = {
    pending: { label: "Needs approval", tone: "warning" },
    submitting: { label: "Working", tone: "neutral" },
    approved: { label: "Approved", tone: "success" },
    rejected: { label: "Canceled", tone: "neutral" },
    failed: { label: "Failed", tone: "danger" },
};
/**
 * An action an assistant proposes, for a person to approve or cancel. A
 * destructive one stays locked until they tick its acknowledgement.
 */
export const HitlActionCard = ({ action, onApprove, onReject, collapseDetails = false, styles: slotStyles, style, }) => {
    const { colors, density, spacing } = useTheme();
    const gap = getDensityScale(density).space(spacing.md);
    const styles = useStyles();
    const slot = useSlots("HitlActionCard", slotStyles);
    const isDestructive = action.risk === "destructive";
    const [own, setOwn] = useState({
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
            }
            catch (reason) {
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
        if (rejecting.current)
            return;
        rejecting.current = true;
        const before = own.status;
        setOwn({ status: "submitting" });
        try {
            await onReject?.(action);
            setOwn({ status: "rejected" });
        }
        catch (reason) {
            setOwn({
                status: before,
                error: describeError(reason, "That was not canceled. Try again."),
            });
        }
        finally {
            rejecting.current = false;
        }
    };
    const status = action.status ?? own.status;
    const error = isControlled ? action.error : own.error;
    const badge = statusBadges[status];
    const isOpen = canDecide(status) || status === "submitting";
    const [chosen, setChosen] = useState(null);
    const showsDetails = !collapseDetails || (chosen ?? isOpen);
    const isBusy = status === "submitting" || hitl.isPending;
    const confirmLabel = action.confirmLabel ?? (isDestructive ? "Confirm" : "Approve");
    return (_jsxs(View, { role: "group", "aria-label": action.title, testID: `action-${action.id}`, style: slot(["root", action.risk], [styles.card, isDestructive && styles.cardDestructive], style), children: [_jsxs(View, { style: slot("header", [
                    styles.header,
                    isDestructive && styles.headerDestructive,
                ]), children: [_jsx(Heading, { level: 3, style: slot("title", [
                            styles.title,
                            isDestructive && { color: colors.dangerText },
                        ]), children: action.title }), _jsx(Badge, { size: "sm", dot: true, tone: status === "pending" && isDestructive ? "danger" : badge.tone, children: badge.label })] }), _jsxs(View, { style: styles.body, children: [action.description && (_jsx(Text, { style: slot("description", styles.description), children: action.description })), action.payload && action.payload.length > 0 && (_jsxs(View, { children: [collapseDetails && (_jsx(Button, { size: "sm", variant: "ghost", "aria-expanded": showsDetails, onPress: () => setChosen(!showsDetails), style: styles.detailsButton, testID: `details-${action.id}`, children: showsDetails ? "Hide details" : "Show details" })), _jsx(Collapsible, { open: showsDetails, children: _jsx(View, { style: slot("payload", styles.payload), children: action.payload.map(({ label, value }) => (_jsxs(View, { style: slot("payloadRow", styles.payloadRow), children: [_jsx(Text, { variant: "label", tone: "muted", style: slot("payloadLabel", styles.payloadLabel), children: label }), _jsx(Text, { variant: "label", tabular: true, style: slot("payloadValue", styles.payloadValue), children: value })] }, label))) }) })] })), _jsx(Collapsible, { open: Boolean(error) && canDecide(status), gap: gap, unmountOnCollapse: true, children: error && canDecide(status) && (_jsxs(View, { role: "alert", style: styles.error, children: [_jsx(CircleAlert, { size: 16, color: colors.dangerText, strokeWidth: 2 }), _jsx(Text, { variant: "label", tone: "danger", style: styles.errorText, children: error })] })) }), _jsx(Collapsible, { open: isDestructive && isOpen, gap: gap, unmountOnCollapse: true, children: isDestructive && isOpen && (_jsx(Checkbox, { tone: "danger", label: action.acknowledgement ??
                                "I checked the details. This cannot be undone.", checked: hitl.acknowledged, onCheckedChange: hitl.setAcknowledged, disabled: isBusy, style: slot("acknowledgement"), testID: `acknowledge-${action.id}` })) }), _jsx(Collapsible, { open: isOpen, gap: gap, unmountOnCollapse: true, children: isOpen && (_jsxs(View, { style: slot("actions", styles.actions), children: [_jsx(Button, { size: "sm", variant: "outline", onPress: () => void reject(), disabled: isBusy, style: slot("cancelButton"), testID: `reject-${action.id}`, children: "Cancel" }), _jsx(Button, { size: "sm", variant: isDestructive ? "danger" : "primary", onPress: () => void hitl.confirm(), loading: hitl.isPending, disabled: !hitl.isPending && (isBusy || !hitl.canConfirm), style: slot("confirmButton"), testID: `approve-${action.id}`, children: status === "failed" ? `Retry: ${confirmLabel}` : confirmLabel })] })) })] })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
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
});
