"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { textSize } from "../tokens/scales.js";
import { CheckMark } from "./CheckMark.js";
import { Text } from "./Text.js";
/** One line to tick in a short list. It looks like an option of a filter. */
export const ChoiceRow = ({ role, label, checked, disabled = false, onPress, testID, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const slot = useSlots("SearchableFilter", undefined, "Select");
    const { touch } = useResponsive();
    const { row } = getDensityScale(density);
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    return (_jsxs(Pressable, { ...interactionProps, ...webProps({
            onKeyDown: (event) => {
                if (event.key !== " " || disabled)
                    return;
                event.preventDefault();
                onPress();
            },
        }), role: role, "aria-label": label, "aria-checked": checked, disabled: disabled, onPress: onPress, testID: testID, style: slot("option", [
            styles.row,
            { minHeight: touch ? row.touch + 4 : row.pointer },
            hovered && !disabled && styles.hovered,
            focusRing,
        ]), children: [_jsx(View, { style: slot(["checkbox", checked && "checkboxSelected"], [
                    styles.box,
                    role === "radio" && styles.round,
                    checked && styles.boxChecked,
                    disabled && styles.boxDisabled,
                ]), children: _jsx(CheckMark, { checked: checked, size: 12, color: disabled ? colors.textSubtle : colors.onAccent, style: disabled ? undefined : slot("check") }) }), _jsx(Text, { numberOfLines: 1, tone: disabled ? "subtle" : "default", style: slot("optionLabel", styles.label), children: label })] }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing, typography }) => ({
    row: {
        alignItems: "center",
        borderRadius: radii.md,
        flexDirection: "row",
        gap: spacing.sm,
        paddingHorizontal: spacing.sm,
    },
    hovered: { backgroundColor: colors.surfaceHover },
    box: {
        alignItems: "center",
        backgroundColor: colors.surface,
        borderColor: colors.controlBorder,
        borderRadius: radii.sm,
        borderWidth: Math.max(1.5, borders.width),
        height: 18,
        justifyContent: "center",
        width: 18,
    },
    round: { borderRadius: radii.full },
    boxChecked: { backgroundColor: colors.accent, borderColor: colors.accent },
    boxDisabled: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
    },
    label: { flex: 1, ...textSize(typography.control) },
}));
