"use client";
import { useState } from "react";
import { useTheme } from "../theme/ThemeProvider.js";
import { isWeb, noOutline, toElement } from "./web.js";
/**
 * Hover, press and keyboard-focus state for a Pressable. The focus ring follows
 * `:focus-visible`, so pointer clicks never leave a ring behind.
 */
export const useInteraction = () => {
    const [hovered, setHovered] = useState(false);
    const [pressed, setPressed] = useState(false);
    const [focusVisible, setFocusVisible] = useState(false);
    return {
        hovered,
        pressed,
        focusVisible,
        interactionProps: {
            onHoverIn: () => setHovered(true),
            onHoverOut: () => setHovered(false),
            onPressIn: () => setPressed(true),
            onPressOut: () => setPressed(false),
            onFocus: (event) => setFocusVisible(toElement(event.target)?.matches(":focus-visible") ?? false),
            onBlur: () => setFocusVisible(false),
        },
    };
};
/** Focus outline. Inset it (`offset: -2`) inside clipped or flush containers. */
export const useFocusRing = (visible, offset = 2) => {
    const { colors } = useTheme();
    if (!isWeb)
        return {};
    return visible
        ? {
            outlineColor: colors.focusRing,
            outlineOffset: offset,
            outlineStyle: "solid",
            outlineWidth: 2,
        }
        : noOutline;
};
