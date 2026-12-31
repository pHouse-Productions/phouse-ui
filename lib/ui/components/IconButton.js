"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { ActivityIndicator, StyleSheet, } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { usePressScale } from "../platform/useMotion.js";
import { usePressTarget } from "../platform/usePressTarget.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webProps } from "../platform/web.js";
import { splitIconStyle, useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getControlHeight } from "../tokens/scales.js";
import { getButtonColors, } from "./buttonColors.js";
import { AnimatedPressable } from "./AnimatedPressable.js";
import { opensElsewhere } from "./sideMenuModel.js";
import { SlotIcon } from "./SlotIcon.js";
export const IconButton = ({ icon, "aria-label": ariaLabel, onPress, stopPropagation = false, title, href, pressed: isOn, "aria-expanded": ariaExpanded, "aria-controls": ariaControls, "aria-haspopup": ariaHasPopup, variant = "ghost", tone = "default", size = "md", loading = false, disabled = false, testID, styles: slotStyles, style, ref, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const slot = useSlots("IconButton", slotStyles);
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
    const side = getControlHeight(size, touch, density);
    // A theme's icon color is for a plain button. It would hide that a button is off, red
    // or filled, so there only the button's own `styles` can change the color.
    const hasStateColor = disabled ||
        tone === "danger" ||
        variant === "primary" ||
        variant === "danger";
    const iconStyle = [
        slot("icon"),
        hasStateColor && {
            color: splitIconStyle(slotStyles?.icon, palette.content).color,
        },
    ];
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
            width: side,
            height: side,
            backgroundColor: palette.background,
            borderColor: palette.border,
        },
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
    return (_jsx(AnimatedPressable, { ...interactionProps, ...webProps({
            "aria-controls": ariaControls,
            "aria-haspopup": ariaHasPopup,
            "aria-pressed": isOn,
        }), ...targetProps, ...(isLink ? { href } : {}), role: isLink ? "link" : "button", "aria-label": ariaLabel, "aria-busy": loading, "aria-expanded": ariaExpanded, "aria-selected": isWeb ? undefined : isOn, onPress: handlePress(press), testID: testID, style: [frame, pressScale], children: loading ? (_jsx(ActivityIndicator, { size: 16, color: splitIconStyle(iconStyle, palette.content).color })) : (_jsx(SlotIcon, { icon: icon, size: size === "lg" ? 20 : size === "md" ? 18 : 16, color: palette.content, strokeWidth: 1.75, style: iconStyle })) }));
};
const useStyles = createThemedStyles(({ borders, radii }) => ({
    base: {
        alignItems: "center",
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexShrink: 0,
        justifyContent: "center",
    },
}));
