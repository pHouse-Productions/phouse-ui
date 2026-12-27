"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { ActivityIndicator, StyleSheet, } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { usePressScale } from "../platform/useMotion.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webProps } from "../platform/web.js";
import { splitIconStyle, useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getControlHeight } from "../tokens/scales.js";
import { getButtonColors } from "./buttonColors.js";
import { AnimatedPressable } from "./AnimatedPressable.js";
import { opensElsewhere } from "./sideMenuModel.js";
import { SlotIcon } from "./SlotIcon.js";
export const IconButton = ({ icon, "aria-label": ariaLabel, onPress, href, "aria-expanded": ariaExpanded, "aria-controls": ariaControls, "aria-haspopup": ariaHasPopup, variant = "ghost", size = "md", loading = false, disabled = false, testID, styles: slotStyles, style, ref, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const slot = useSlots("IconButton", slotStyles);
    const { touch } = useResponsive();
    const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const palette = getButtonColors(colors, variant, {
        hovered,
        pressed,
        disabled,
    });
    const side = getControlHeight(size, touch, density);
    const iconStyle = slot("icon");
    const frame = slot([
        "root",
        variant,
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
    const pressScale = usePressScale(pressed, StyleSheet.flatten(frame)?.transform);
    const isLink = isWeb && Boolean(href) && !disabled && !loading;
    const press = (event) => {
        if (isLink) {
            if (!onPress || opensElsewhere(event))
                return;
            event.preventDefault();
        }
        onPress?.();
    };
    return (_jsx(AnimatedPressable, { ...interactionProps, ...webProps({
            "aria-controls": ariaControls,
            "aria-haspopup": ariaHasPopup,
        }), ref: ref, ...(isLink ? { href } : {}), role: isLink ? "link" : "button", "aria-label": ariaLabel, "aria-busy": loading, "aria-expanded": ariaExpanded, disabled: disabled || loading, onPress: press, testID: testID, style: [frame, pressScale], children: loading ? (_jsx(ActivityIndicator, { size: 16, color: splitIconStyle(iconStyle, palette.content).color })) : (_jsx(SlotIcon, { icon: icon, size: size === "lg" ? 20 : size === "md" ? 18 : 16, color: palette.content, strokeWidth: 1.75, style: iconStyle })) }));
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
