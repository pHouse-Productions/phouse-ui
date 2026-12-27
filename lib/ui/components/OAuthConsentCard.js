"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Eye from "lucide-react-native/icons/eye";
import PencilLine from "lucide-react-native/icons/pencil-line";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import { useState } from "react";
import { View } from "react-native";
import { useAsyncAction } from "../hooks/useAsyncAction.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { textSize } from "../tokens/scales.js";
import { getToneColors } from "../tokens/theme.js";
import { Badge } from "./Badge.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Card, CardContent } from "./Card.js";
import { Collapsible } from "./Collapsible.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { ActionRow } from "./overlayParts.js";
import { Heading, Text } from "./Text.js";
const accessInfo = {
    read: { icon: Eye, label: "Read", tone: "neutral" },
    write: { icon: PencilLine, label: "Can change", tone: "warning" },
    destructive: { icon: TriangleAlert, label: "Can delete", tone: "danger" },
};
const accessOrder = ["destructive", "write", "read"];
/** The page where a person decides what another app may do with their account. */
export const OAuthConsentCard = ({ client, scopes, account, onApprove, onDeny, confirmFor = "destructive", styles: slotStyles, style, }) => {
    const { density, spacing } = useTheme();
    const gap = getDensityScale(density).space(spacing.lg);
    const styles = useStyles();
    const slot = useSlots("OAuthConsentCard", slotStyles);
    // One lock, so a slow "yes" and a quick "no" never both go out.
    const action = useAsyncAction();
    const [choice, setChoice] = useState(null);
    const [isDone, setDone] = useState(false);
    const [isConfirming, setConfirming] = useState(false);
    // The riskiest first, where people look.
    const sorted = accessOrder.flatMap((access) => scopes.filter((scope) => scope.access === access));
    const risky = sorted.filter(({ access }) => access === "destructive" ||
        (confirmFor === "elevated" && access === "write"));
    const needsConfirm = confirmFor !== "never" && risky.length > 0;
    const decide = async (next) => {
        if (isDone)
            return;
        setChoice(next);
        const result = await action.run(next === "approve" ? onApprove : onDeny, "That did not go through. Try again.");
        if (result.ok)
            setDone(true);
    };
    const isRunning = (name) => action.isPending && choice === name;
    const isLocked = action.isPending || isDone;
    return (_jsxs(Card, { padding: "lg", style: slot("root", styles.root, style), children: [_jsxs(CardContent, { style: styles.content, children: [_jsxs(View, { style: slot("header", styles.header), children: [client.icon, _jsx(Heading, { level: 1, variant: "title", style: slot("title"), children: `Let ${client.name} use your account?` }), client.subtitle && (_jsx(Text, { tone: "muted", style: slot("subtitle"), children: client.subtitle }))] }), _jsxs(View, { style: slot("account", styles.fact), children: [_jsx(Text, { variant: "label", tone: "muted", style: styles.quiet, children: "Signed in as" }), _jsx(Text, { variant: "label", selectable: true, style: styles.factValue, children: account.name
                                    ? `${account.name} (${account.email})`
                                    : account.email })] }), _jsxs(View, { style: styles.scopeBlock, children: [_jsx(Heading, { level: 2, variant: "label", children: `${client.name} will be able to` }), _jsx(View, { role: "list", style: slot("scopes", styles.scopes), children: sorted.map((scope) => (_jsx(ScopeRow, { scope: scope, slot: slot }, scope.id))) })] }), _jsxs(View, { style: slot("redirect", styles.redirect), children: [_jsx(Text, { variant: "label", tone: "muted", style: styles.quiet, children: "After you choose, you go to" }), _jsx(Text, { variant: "mono", selectable: true, style: slot("redirectHost", styles.redirectHost), testID: "oauth-redirect-host", children: client.redirectHost }), _jsx(Text, { variant: "caption", tone: "muted", children: "Only continue if you know this address." })] }), _jsx(Collapsible, { open: Boolean(action.error), gap: gap, unmountOnCollapse: true, children: action.error && _jsx(Banner, { tone: "danger", title: action.error }) }), _jsx(Collapsible, { open: isDone, gap: gap, unmountOnCollapse: true, children: isDone && (_jsx(Banner, { tone: choice === "approve" ? "success" : "info", title: choice === "approve" ? "Access approved" : "Access denied", children: `Taking you back to ${client.redirectHost}.` })) }), _jsxs(ActionRow, { style: slot("actions"), children: [_jsx(Button, { variant: "outline", onPress: () => void decide("deny"), loading: isRunning("deny"), disabled: isLocked && !isRunning("deny"), testID: "oauth-deny", children: "Deny" }), _jsx(Button, { onPress: () => {
                                    if (needsConfirm)
                                        setConfirming(true);
                                    else
                                        void decide("approve");
                                }, loading: isRunning("approve"), disabled: isLocked && !isRunning("approve"), testID: "oauth-approve", children: "Approve" })] })] }), _jsx(ConfirmDialog, { visible: isConfirming, onClose: () => setConfirming(false), 
                // A failure shows on the card, in its own words.
                onConfirm: () => decide("approve"), variant: risky.some(({ access }) => access === "destructive")
                    ? "destructive"
                    : "default", title: `Give ${client.name} this much access?`, description: "It could do this without asking you again:", confirmLabel: "Approve access", cancelLabel: "Go back", children: _jsx(View, { role: "list", style: slot("scopes", styles.scopes), children: risky.map((scope) => (_jsx(ScopeRow, { scope: scope, slot: slot }, scope.id))) }) })] }));
};
const ScopeRow = ({ scope: { label, description, access }, slot, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const { icon: Icon, label: accessLabel, tone } = accessInfo[access];
    const isElevated = access !== "read";
    const palette = getToneColors(colors, tone);
    return (_jsxs(View, { role: "listitem", testID: `oauth-scope-${access}`, style: slot(["scope", isElevated && "scopeElevated"], [
            styles.scope,
            isElevated && [
                styles.scopeElevated,
                { borderLeftColor: palette.solid },
            ],
        ]), children: [_jsx(Icon, { size: 18, color: palette.text, strokeWidth: 2 }), _jsxs(View, { style: styles.scopeText, children: [_jsx(Text, { style: slot("scopeLabel", styles.scopeLabel), children: label }), description && (_jsx(Text, { variant: "label", tone: "muted", style: slot("scopeDescription", styles.quiet), children: description }))] }), _jsx(Badge, { size: "sm", tone: tone, children: accessLabel })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
    const { space } = getDensityScale(density);
    return {
        root: { alignSelf: "center", maxWidth: 520, width: "100%" },
        content: { gap: space(spacing.lg) },
        header: { gap: spacing.xs },
        quiet: { fontWeight: "400" },
        fact: {
            columnGap: spacing.sm,
            flexDirection: "row",
            flexWrap: "wrap",
        },
        factValue: { flexShrink: 1 },
        scopeBlock: { gap: spacing.sm },
        scopes: { borderTopColor: colors.border, borderTopWidth: borders.width },
        scope: {
            alignItems: "center",
            borderBottomColor: colors.border,
            borderBottomWidth: borders.width,
            flexDirection: "row",
            gap: spacing.md,
            paddingVertical: space(spacing.sm) + 2,
        },
        scopeElevated: {
            borderLeftWidth: borders.strongWidth + 1,
            paddingLeft: spacing.md,
        },
        scopeText: { flex: 1, gap: spacing.xxs, minWidth: 0 },
        scopeLabel: textSize(typography.control),
        redirect: {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.borderStrong,
            borderRadius: radii.md,
            borderWidth: borders.width,
            gap: spacing.xxs,
            padding: spacing.md,
        },
        redirectHost: { fontWeight: "700", ...textSize(typography.section) },
    };
});
