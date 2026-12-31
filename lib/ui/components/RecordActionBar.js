"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from "react";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { ActionRow } from "./overlayParts.js";
import { hasContent, SummaryContent } from "./summaryContent.js";
import { Text } from "./Text.js";
const toneProps = {
    default: { variant: "outline" },
    primary: { variant: "primary" },
    danger: { variant: "outline", tone: "danger" },
};
/** A record's visible actions, with the reason beside each one that cannot run. */
export const RecordActionBar = ({ placement, actions, run, pendingId, busy = false, summary, testID, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("RecordActionBar", slotStyles);
    const baseId = useId();
    const { isWide } = useResponsive();
    const isFooter = placement === "footer";
    const hasSummary = isFooter && hasContent(summary);
    if (actions.length === 0 && !hasSummary)
        return null;
    const hintId = (action) => `${baseId}-${action.id}`;
    const getHint = ({ label, description, unavailable }) => {
        if (!unavailable)
            return isFooter ? description : undefined;
        // Beside other buttons, a reason has to say which one it is about.
        return actions.length > 1 ? `${label}: ${unavailable}` : unavailable;
    };
    const hints = actions.map((action) => {
        const hint = getHint(action);
        return (Boolean(hint) && (_jsx(Text, { id: hintId(action), variant: "caption", tone: "muted", style: slot("hint"), children: hint }, action.id)));
    });
    const buttons = actions.map((action) => (_jsx(Button, { ...toneProps[action.tone ?? "default"], size: isFooter ? "md" : "sm", leftIcon: action.icon, "aria-label": action.accessibilityLabel, "aria-describedby": getHint(action) ? hintId(action) : undefined, loading: action.id === pendingId, disabled: Boolean(action.unavailable) ||
            (action.id !== pendingId && (busy || pendingId !== undefined)), onPress: () => run(action), testID: action.testID, children: action.label }, action.id)));
    const footerRow = actions.length > 0 && (_jsx(ActionRow, { style: slot("actions"), children: buttons }));
    return (_jsxs(View, { role: "group", "aria-label": actions.length > 0 ? "Actions" : "Summary", style: slot("root", styles.root, style), testID: testID, children: [isFooter && hints, isFooter ? (hasSummary ? (_jsxs(View, { style: [styles.footer, isWide && styles.footerWide], children: [_jsx(View, { style: slot("summary", [isWide && styles.summaryWide]), children: _jsx(SummaryContent, { children: summary }) }), footerRow] })) : (footerRow)) : (_jsx(View, { style: slot("actions", styles.bar), children: buttons })), !isFooter && hints] }));
};
const useStyles = createThemedStyles(({ spacing }) => ({
    root: { gap: spacing.sm, width: "100%" },
    footer: { gap: spacing.sm },
    footerWide: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "flex-end",
    },
    summaryWide: { flexBasis: 200, flexGrow: 1, flexShrink: 1 },
    bar: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
}));
