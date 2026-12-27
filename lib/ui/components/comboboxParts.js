"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import Plus from "lucide-react-native/icons/plus";
import { ActivityIndicator, Pressable, View, } from "react-native";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb } from "../platform/web.js";
import { splitIconStyle } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { textSize } from "../tokens/scales.js";
import { Button } from "./Button.js";
import { Text } from "./Text.js";
/** What the search is doing: loading, or a problem with a way to try again. */
export const SearchStatus = ({ combobox: { isSearching, error, createError, retry }, frameStyle, textStyle, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const problem = createError ?? (isSearching ? null : error);
    if (!problem && !isSearching)
        return null;
    return (_jsxs(View, { role: problem ? "alert" : "status", style: frameStyle([styles.status, problem !== null && styles.problem]), testID: "combobox-status", children: [problem ? (_jsx(CircleAlert, { size: 14, color: colors.dangerText, strokeWidth: 2 })) : (_jsx(ActivityIndicator, { size: 14, color: colors.textSubtle })), _jsx(Text, { variant: "label", tone: problem ? "danger" : "subtle", style: textStyle(styles.statusText), children: problem ?? "Searching" }), problem && !createError && (_jsx(Button, { size: "sm", variant: "ghost", onPress: () => retry(), children: "Try again" }))] }));
};
export const CreateRow = ({ combobox, label, frameStyle, labelStyle, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const { touch } = useResponsive();
    const { row } = getDensityScale(density);
    const active = isWeb && combobox.highlightedIndex === combobox.options.length;
    const wordStyle = labelStyle([
        styles.createLabel,
        { color: colors.accentText },
    ]);
    const ink = splitIconStyle(wordStyle, colors.accentText).color;
    return (_jsxs(Pressable, { ...combobox.getCreateProps(), "aria-label": label, testID: "combobox-create", style: frameStyle(active, [
            styles.createRow,
            { minHeight: touch ? row.touch + 8 : row.pointer },
            active && styles.createActive,
        ]), children: [combobox.isCreating ? (_jsx(ActivityIndicator, { size: 16, color: ink })) : (_jsx(Plus, { size: 16, color: ink, strokeWidth: 2 })), _jsx(Text, { style: wordStyle, children: label })] }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing, typography }) => ({
    status: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.sm,
        minHeight: 32,
        paddingHorizontal: spacing.md,
    },
    problem: { backgroundColor: colors.dangerSoft },
    statusText: { flex: 1, fontWeight: "400" },
    createRow: {
        alignItems: "center",
        borderRadius: radii.md,
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexDirection: "row",
        gap: spacing.sm,
        paddingHorizontal: spacing.sm,
        paddingVertical: 6,
    },
    createActive: { backgroundColor: colors.surfaceHover },
    createLabel: {
        flex: 1,
        ...textSize(typography.control),
        fontWeight: "600",
    },
}));
