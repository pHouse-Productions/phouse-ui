"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Animated, Pressable, View, } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useCssTransition } from "../platform/useMotion.js";
import { useResponsive } from "../platform/useResponsive.js";
import { splitIconStyle, useSlots, } from "../theme/slots.js";
import { getShadowStyle } from "../theme/shadowStyle.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getControlHeight } from "../tokens/scales.js";
import { Text } from "./Text.js";
import { useRovingFocus } from "./useRovingFocus.js";
import { useSlidingIndicator } from "./useSlidingIndicator.js";
const pillInset = 2;
/** Switches one view between two to five short, mutually exclusive options. */
export const SegmentedControl = ({ options, value, onValueChange, "aria-label": ariaLabel, size = "md", fullWidth = false, iconOnly = false, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("SegmentedControl", slotStyles);
    const { density } = useTheme();
    const { touch } = useResponsive();
    const values = options.map((option) => option.value);
    const { frame, onItemLayout } = useSlidingIndicator(values, value);
    const rovingProps = useRovingFocus(values, value, onValueChange);
    return (_jsx(View, { style: styles.hug, children: _jsx(View, { role: "radiogroup", "aria-label": ariaLabel, style: slot("root", [
                styles.track,
                { height: getControlHeight(size, touch, density) },
                fullWidth && styles.fullWidth,
            ], style), children: _jsxs(View, { style: [styles.lane, fullWidth && styles.fullWidth], children: [frame && (_jsx(Animated.View, { style: [
                            slot("indicator", styles.pill),
                            {
                                left: frame.left,
                                width: Animated.subtract(frame.width, pillInset * 2),
                            },
                        ] })), options.map((option) => (_jsx(Segment, { ...rovingProps(option.value), option: option, slot: slot, selected: option.value === value, fullWidth: fullWidth, iconOnly: iconOnly, onPress: () => onValueChange(option.value), onLayout: (layout) => onItemLayout(option.value, layout) }, option.value)))] }) }) }));
};
const Segment = ({ option, slot, selected, fullWidth, iconOnly, onPress, onLayout, ...roving }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const tone = selected || hovered ? colors.text : colors.textMuted;
    const transition = useCssTransition("color");
    const labelStyle = slot(["label", selected && "labelSelected"], [transition, { color: tone }]);
    const { color } = splitIconStyle(labelStyle, tone);
    const Icon = option.icon;
    return (_jsxs(Pressable, { ...interactionProps, ...roving, role: "radio", "aria-label": option.label, "aria-checked": selected, onPress: onPress, onLayout: (event) => onLayout(event.nativeEvent.layout), style: slot("segment", [
            styles.segment,
            fullWidth && styles.segmentFill,
            iconOnly && styles.segmentIcon,
            focusRing,
        ]), children: [Icon && _jsx(Icon, { size: iconOnly ? 16 : 14, color: color, strokeWidth: 2 }), !(iconOnly && Icon) && (_jsx(Text, { variant: "label", numberOfLines: 1, style: labelStyle, children: option.label }))] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, scheme, shadows, radii, spacing }) => ({
    hug: { flexDirection: "row", maxWidth: "100%" },
    track: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexDirection: "row",
        maxWidth: "100%",
    },
    fullWidth: { flex: 1 },
    // Segments report positions inside this box, so no border shifts the pill.
    lane: { flexDirection: "row", maxWidth: "100%" },
    pill: {
        backgroundColor: scheme === "light" ? colors.surface : colors.surfacePressed,
        borderColor: colors.borderStrong,
        borderRadius: radii.sm,
        borderWidth: borders.width,
        bottom: pillInset,
        ...getShadowStyle(shadows.sm),
        marginLeft: pillInset,
        position: "absolute",
        top: pillInset,
    },
    segment: {
        alignItems: "center",
        borderRadius: radii.md,
        flexDirection: "row",
        flexShrink: 1,
        gap: 6,
        justifyContent: "center",
        minWidth: 44,
        paddingHorizontal: getDensityScale(density).space(spacing.md),
    },
    segmentIcon: { minWidth: 36, paddingHorizontal: spacing.sm },
    segmentFill: { flex: 1, paddingHorizontal: spacing.sm },
}));
