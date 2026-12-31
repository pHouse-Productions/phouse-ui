"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useContext } from "react";
import { ActivityIndicator, StyleSheet, View, } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { usePressScale } from "../platform/useMotion.js";
import { usePressTarget } from "../platform/usePressTarget.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webProps } from "../platform/web.js";
import { splitIconStyle, useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getControlHeight } from "../tokens/scales.js";
import { getButtonColors, } from "./buttonColors.js";
import { AnimatedPressable } from "./AnimatedPressable.js";
import { opensElsewhere } from "./sideMenuModel.js";
import { SlotIcon } from "./SlotIcon.js";
import { Text } from "./Text.js";
/** Lets stacked action rows stretch their buttons without a prop on each. */
export const FillButtonsContext = createContext(false);
export const Button = ({ children, onPress, stopPropagation = false, title, href, variant = "primary", tone = "default", size = "md", leftIcon, rightIcon, loading = false, disabled = false, fullWidth = false, "aria-label": ariaLabel, "aria-describedby": ariaDescribedBy, "aria-expanded": ariaExpanded, "aria-controls": ariaControls, "aria-haspopup": ariaHasPopup, pressed: isOn, "aria-pressed": ariaPressed = isOn, styles: slotStyles, style, testID, ref, }) => {
    const { colors, density, spacing } = useTheme();
    const styles = useStyles();
    const slot = useSlots("Button", slotStyles);
    const fill = useContext(FillButtonsContext) || fullWidth;
    const { touch } = useResponsive();
    const interaction = useInteraction();
    const { hovered, focusVisible, interactionProps } = interaction;
    const { targetProps, holdsTouch, handlePress } = usePressTarget({
        ref,
        title,
        stopPropagation,
        inactive: disabled || loading,
    });
    const isHeld = interaction.pressed && !holdsTouch;
    const pressed = isHeld || isOn === true;
    const focusRing = useFocusRing(focusVisible);
    const palette = getButtonColors(colors, variant, { hovered, pressed, disabled }, tone);
    const horizontalPadding = getDensityScale(density).space({ sm: spacing.md, toolbar: spacing.md, md: spacing.lg, lg: 20 }[size]);
    const labelStyle = slot("label", [styles.label, { color: palette.content }]);
    // Icons and the spinner follow a custom label color.
    const { color: ink } = splitIconStyle(labelStyle, palette.content);
    const iconSize = size === "sm" || size === "toolbar" ? 14 : 16;
    const frame = slot([
        "root",
        variant,
        tone === "danger" && "dangerTone",
        hovered && "hovered",
        pressed && "pressed",
        disabled && "disabled",
    ], [
        styles.base,
        {
            minHeight: getControlHeight(size, touch, density),
            paddingHorizontal: horizontalPadding,
            backgroundColor: palette.background,
            borderColor: palette.border,
        },
        fill && styles.fill,
        focusRing,
    ], style);
    const pressScale = usePressScale(isHeld, StyleSheet.flatten(frame)?.transform);
    const isLink = isWeb && Boolean(href) && !disabled && !loading;
    const press = (event) => {
        if (isLink && event) {
            if (!onPress || opensElsewhere(event))
                return;
            event.preventDefault();
        }
        onPress?.(event);
    };
    return (_jsx(View, { style: styles.hug, children: _jsxs(AnimatedPressable, { ...interactionProps, ...webProps({
                "aria-controls": ariaControls,
                "aria-describedby": ariaDescribedBy,
                "aria-haspopup": ariaHasPopup,
                "aria-pressed": ariaPressed,
            }), ...targetProps, ...(isLink ? { href } : {}), role: isLink ? "link" : "button", "aria-label": ariaLabel ?? children, "aria-busy": loading, "aria-expanded": ariaExpanded, "aria-selected": isWeb ? undefined : ariaPressed, onPress: handlePress(press), testID: testID, style: [frame, pressScale], children: [_jsxs(View, { style: slot("content", [styles.content, loading && styles.hidden]), children: [leftIcon && (_jsx(SlotIcon, { icon: leftIcon, size: iconSize, color: palette.content, style: slot("icon", { color: ink }) })), _jsx(Text, { variant: size === "lg" ? "body" : "label", numberOfLines: 1, style: labelStyle, children: children }), rightIcon && (_jsx(SlotIcon, { icon: rightIcon, size: iconSize, color: palette.content, style: slot("icon", { color: ink }) }))] }), loading && (_jsx(View, { style: styles.spinner, children: _jsx(ActivityIndicator, { size: 16, color: ink }) }))] }) }));
};
const useStyles = createThemedStyles(({ borders, radii, spacing }) => ({
    // Keeps content width in a column and follows alignment in a row.
    hug: { flexDirection: "row" },
    base: {
        alignItems: "center",
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexShrink: 0,
        justifyContent: "center",
    },
    fill: { flexGrow: 1, flexShrink: 1 },
    content: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
    label: { fontWeight: "600" },
    hidden: { opacity: 0 },
    spinner: {
        ...StyleSheet.absoluteFill,
        alignItems: "center",
        justifyContent: "center",
    },
}));
