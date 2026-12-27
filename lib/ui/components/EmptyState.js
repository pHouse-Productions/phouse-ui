"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { View } from "react-native";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { SlotIcon } from "./SlotIcon.js";
import { Heading, Text } from "./Text.js";
export const EmptyState = ({ title, description, icon, action, styles: slotStyles, style, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const slot = useSlots("EmptyState", slotStyles);
    return (_jsxs(View, { style: slot("root", styles.root, style), children: [icon && (_jsx(SlotIcon, { icon: icon, size: 24, color: colors.textSubtle, strokeWidth: 1.5, style: slot("icon") })), _jsxs(View, { style: styles.text, children: [_jsx(Heading, { level: 3, align: "center", style: slot("title"), children: title }), description && (_jsx(Text, { tone: "muted", align: "center", style: slot("description"), children: description }))] }), action] }));
};
const useStyles = createThemedStyles(({ density, spacing }) => ({
    root: {
        alignItems: "center",
        gap: spacing.lg,
        paddingHorizontal: spacing.xl,
        paddingVertical: getDensityScale(density).space(spacing.xxxl),
    },
    text: { alignItems: "center", gap: spacing.xs, maxWidth: 380 },
}));
