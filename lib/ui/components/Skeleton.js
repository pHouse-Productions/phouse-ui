"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Animated, View, } from "react-native";
import { useReducedMotion } from "../platform/useReducedMotion.js";
import { isWeb } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
/** Fades up and down, and holds still for people who turned motion off. */
const usePulse = () => {
    const reduced = useReducedMotion();
    const [opacity] = useState(() => new Animated.Value(1));
    useEffect(() => {
        if (reduced) {
            opacity.setValue(1);
            return;
        }
        const fade = (toValue) => Animated.timing(opacity, {
            toValue,
            duration: 700,
            useNativeDriver: !isWeb,
        });
        const animation = Animated.loop(Animated.sequence([fade(0.5), fade(1)]));
        animation.start();
        return () => animation.stop();
    }, [reduced, opacity]);
    return opacity;
};
/** Holds the place of content that is still loading. */
export const Skeleton = ({ variant = "rect", width, height, radius, lines = 3, "aria-label": ariaLabel, testID, styles: slotStyles, style, }) => {
    const { radii, typeScale } = useTheme();
    const styles = useStyles();
    const slot = useSlots("Skeleton", slotStyles);
    const cardSlot = useSlots("Card", undefined);
    const opacity = usePulse();
    const shape = (own, key) => (_jsx(View, { style: slot("shape", [styles.shape, own]) }, key));
    const { fontSize, lineHeight } = typeScale.body;
    const text = (_jsx(View, { style: { gap: Math.max(6, lineHeight - fontSize) }, children: Array.from({ length: Math.max(1, lines) }, (_, index) => shape({
            borderRadius: radius ?? radii.sm,
            height: fontSize,
            // The last line of a paragraph rarely fills the row.
            width: index > 0 && index === lines - 1 ? "60%" : "100%",
        }, index)) }));
    const diameter = height ?? (typeof width === "number" ? width : 40);
    const content = {
        rect: () => shape({
            borderRadius: radius ?? radii.md,
            height: height ?? 80,
            width: "100%",
        }),
        text: () => text,
        circle: () => shape({ borderRadius: radii.full, height: diameter, width: diameter }),
        card: () => (_jsx(View, { style: slot("card", cardSlot(["root", "default"], [styles.card, { minHeight: height }])), children: _jsxs(View, { style: cardSlot("content", styles.cardContent), children: [shape({
                        borderRadius: radii.sm,
                        height: fontSize + 4,
                        width: "45%",
                    }), text] }) })),
    }[variant];
    return (_jsx(Animated.View, { ...(ariaLabel === undefined
            ? { "aria-hidden": true }
            : { role: "status", "aria-label": ariaLabel, "aria-busy": true }), testID: testID, style: [
            slot("root", variant === "circle"
                ? { width: diameter }
                : { alignSelf: width === undefined ? "stretch" : undefined, width }, style),
            { opacity },
        ], children: content() }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => ({
    // Clear on the page, on a card and in a dark theme alike.
    shape: { backgroundColor: colors.surfacePressed },
    card: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderRadius: radii.lg,
        borderWidth: borders.width,
    },
    cardContent: {
        gap: spacing.lg,
        padding: getDensityScale(density).space(spacing.lg),
    },
}));
