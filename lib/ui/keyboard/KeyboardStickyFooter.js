"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useContext, useLayoutEffect, useRef } from "react";
import { View } from "react-native";
import { padForInsets, useInsets } from "../platform/useInsets.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { useKeyboardLift } from "./keyboard.js";
import { KeyboardFrameContext } from "./KeyboardFrame.js";
/**
 * A chat composer or Save bar at the bottom of a screen. Its surface reaches
 * under the Home Indicator, then sits right on the keyboard when that opens.
 * Place it last in a column that fills the screen, or in a `KeyboardSafeView`.
 */
export const KeyboardStickyFooter = ({ children, safeArea = true, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("KeyboardStickyFooter", slotStyles);
    const insets = useInsets();
    const ref = useRef(null);
    const { isVisible, lift } = useKeyboardLift(ref);
    const frame = useContext(KeyboardFrameContext);
    const addFooter = frame?.addFooter;
    useLayoutEffect(() => (safeArea ? addFooter?.() : undefined), [addFooter, safeArea]);
    const movesItself = !frame;
    const ownsInset = safeArea && (movesItself || addFooter !== undefined);
    const bottom = isVisible
        ? movesItself
            ? lift
            : 0
        : ownsInset
            ? insets.bottom
            : 0;
    return (_jsx(View, { ref: ref, style: padForInsets(slot("root", styles.footer, style), { bottom }), children: children }));
};
const useStyles = createThemedStyles(({ borders, colors, density, spacing }) => ({
    footer: {
        backgroundColor: colors.surface,
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexShrink: 0,
        paddingHorizontal: getDensityScale(density).space(spacing.lg),
        paddingVertical: getDensityScale(density).space(spacing.md),
    },
}));
