"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import X from "lucide-react-native/icons/x";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { splitIconStyle } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getChipHeight } from "../tokens/scales.js";
import { ChipPressable } from "./ChipPressable.js";
import { Text } from "./Text.js";
/** A chosen value that goes away when pressed. */
export const RemovableChip = ({ label, actionLabel, chipStyle, labelStyle, compact = false, disabled = false, onRemove, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const { touch } = useResponsive();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const height = getChipHeight(touch, density);
    const inkStyle = labelStyle([styles.chipLabel, { color: colors.accentText }]);
    return (_jsxs(ChipPressable, { ...interactionProps, role: "button", "aria-label": actionLabel, disabled: disabled, onPress: onRemove, pressStyle: styles.press, style: chipStyle([
            styles.chip,
            { minHeight: compact && !touch ? Math.min(26, height) : height },
            hovered && styles.chipHovered,
            focusRing,
        ]), children: [_jsx(Text, { variant: "label", numberOfLines: 1, style: inkStyle, children: label }), _jsx(X, { size: 14, color: splitIconStyle(inkStyle, colors.accentText).color, strokeWidth: 2 })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => ({
    press: { maxWidth: "100%" },
    chip: {
        alignItems: "center",
        backgroundColor: colors.accentSoft,
        borderColor: colors.accentSoft,
        borderRadius: radii.full,
        borderWidth: borders.width,
        flexDirection: "row",
        gap: 6,
        maxWidth: "100%",
        paddingHorizontal: getDensityScale(density).space(spacing.md),
    },
    chipHovered: { borderColor: colors.accentText },
    chipLabel: { flexShrink: 1 },
}));
