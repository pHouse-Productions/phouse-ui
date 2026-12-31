"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from "react";
import { View } from "react-native";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { ActionRow } from "./overlayParts.js";
import { Text } from "./Text.js";
const toneProps = {
    default: { variant: "outline" },
    primary: { variant: "primary" },
    danger: { variant: "outline", tone: "danger" },
};
/** A record's visible actions, with the reason beside each one that cannot run. */
export const RecordActionBar = ({ placement, actions, run, pendingId, busy = false, testID, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("RecordActionBar", slotStyles);
    const baseId = useId();
    if (actions.length === 0)
        return null;
    const isFooter = placement === "footer";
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
    return (_jsxs(View, { role: "group", "aria-label": "Actions", style: slot("root", styles.root, style), testID: testID, children: [isFooter && hints, isFooter ? (_jsx(ActionRow, { style: slot("actions"), children: buttons })) : (_jsx(View, { style: slot("actions", styles.bar), children: buttons })), !isFooter && hints] }));
};
const useStyles = createThemedStyles(({ spacing }) => ({
    root: { gap: spacing.sm, width: "100%" },
    bar: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
}));
