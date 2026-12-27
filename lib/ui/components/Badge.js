"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, View } from "react-native";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getToneColors } from "../tokens/theme.js";
import { Text } from "./Text.js";
export const Badge = ({ children, tone = "neutral", dot, size = "md", styles: slotStyles, style, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const slot = useSlots("Badge", slotStyles);
    const showDot = dot ?? StyleSheet.flatten(slot("dot"))?.display === "flex";
    const palette = getToneColors(colors, tone);
    return (_jsx(View, { style: styles.hug, children: _jsxs(View, { style: slot(["root", tone], [
                styles.base,
                styles[size],
                { backgroundColor: palette.soft },
                tone === "neutral" && styles.quiet,
            ], style), children: [showDot && (_jsx(View, { style: slot("dot", [
                        styles.dot,
                        { backgroundColor: palette.solid },
                    ]) })), _jsx(Text, { variant: "caption", numberOfLines: 1, style: slot("label", [styles.label, { color: palette.text }]), children: children })] }) }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
    hug: { flexDirection: "row", maxWidth: "100%" },
    base: {
        alignItems: "center",
        borderRadius: radii.full,
        flexDirection: "row",
        // A long label is cut off inside its cell instead of covering the next one.
        flexShrink: 1,
        gap: 6,
    },
    // Darker than a hovered row, with an edge, so it never sinks into one.
    quiet: {
        backgroundColor: colors.surfaceHover,
        borderColor: colors.border,
        borderWidth: borders.width,
    },
    sm: { minHeight: 20, paddingHorizontal: 8 },
    md: { minHeight: 24, paddingHorizontal: spacing.sm + 2 },
    dot: { borderRadius: radii.full, flexShrink: 0, height: 6, width: 6 },
    label: { flexShrink: 1, fontWeight: "500", letterSpacing: 0 },
}));
