"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Animated, Pressable, StyleSheet, View, } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useCssTransition, useToggleValue } from "../platform/useMotion.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { Text } from "./Text.js";
const size = (value) => (typeof value === "number" ? value : 0);
/** How far the knob slides inside whatever track and knob the theme draws. */
const getTravel = (track, knob) => {
    const outer = StyleSheet.flatten(track) ?? {};
    const inner = StyleSheet.flatten(knob) ?? {};
    const padding = size(outer.paddingHorizontal ?? outer.padding);
    const edges = 2 * (padding + size(outer.borderWidth));
    return Math.max(0, size(outer.width) - edges - size(inner.width));
};
export const Switch = ({ label, hideLabel = false, description, value, onValueChange, disabled = false, testID, styles: slotStyles, style, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const slot = useSlots("Switch", slotStyles);
    const { row } = getDensityScale(density);
    const { touch } = useResponsive();
    const { focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const toggle = () => onValueChange(!value);
    const position = useToggleValue(value, { spring: true });
    // A color cannot run beside a native slide, so on a phone it has its own value.
    const fill = useToggleValue(value && !isWeb, { native: false });
    const transition = useCssTransition("background-color, border-color");
    const drawTrack = (on) => slot(["track", on && "trackOn"], [
        styles.track,
        transition,
        {
            backgroundColor: disabled
                ? colors.borderStrong
                : on
                    ? colors.accent
                    : colors.controlBorder,
        },
    ]);
    const trackStyle = drawTrack(value);
    const trackFill = () => {
        const [off, on] = [false, true].map((state) => StyleSheet.flatten(drawTrack(state))?.backgroundColor);
        if (isWeb || typeof off !== "string" || typeof on !== "string")
            return null;
        return {
            backgroundColor: fill.interpolate({
                inputRange: [0, 1],
                outputRange: [off, on],
            }),
        };
    };
    const knobStyle = slot(["knob", value && "knobOn"], [
        styles.knob,
        transition,
        {
            backgroundColor: disabled
                ? colors.surfaceSubtle
                : value
                    ? colors.onAccent
                    : colors.surface,
        },
    ]);
    return (_jsxs(Pressable, { ...interactionProps, ...webProps({
            onKeyDown: (event) => {
                if (event.key !== " " || disabled)
                    return;
                event.preventDefault();
                toggle();
            },
        }), role: "switch", "aria-label": label, "aria-checked": value, accessibilityHint: description, disabled: disabled, onPress: toggle, testID: testID, style: slot("root", [
            styles.row,
            { minHeight: touch ? row.touch : row.pointer },
            hideLabel && styles.alone,
            focusRing,
        ], style), children: [!hideLabel && (_jsxs(View, { style: styles.text, children: [_jsx(Text, { tone: disabled ? "subtle" : "default", style: slot("label", styles.label), children: label }), description && (_jsx(Text, { variant: "label", tone: "subtle", style: slot("description", styles.description), children: description }))] })), _jsx(Animated.View, { style: [trackStyle, trackFill()], children: _jsx(Animated.View, { style: [
                        knobStyle,
                        {
                            transform: [
                                {
                                    translateX: position.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0, getTravel(trackStyle, knobStyle)],
                                    }),
                                },
                            ],
                        },
                    ] }) })] }));
};
const useStyles = createThemedStyles(({ radii, spacing, typography }) => ({
    row: {
        alignItems: "center",
        alignSelf: "stretch",
        borderRadius: radii.md,
        flexDirection: "row",
        gap: spacing.lg,
        paddingVertical: spacing.xs,
    },
    alone: { alignSelf: "center" },
    text: { flex: 1, gap: spacing.xxs },
    label: { fontSize: typography.control.fontSize },
    description: { fontWeight: "400" },
    track: {
        borderRadius: radii.full,
        flexShrink: 0,
        height: 22,
        padding: 3,
        width: 38,
    },
    knob: { borderRadius: radii.full, height: 16, width: 16 },
}));
