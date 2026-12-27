"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useLayoutEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, View, } from "react-native";
import { OverlayLayer } from "../platform/OverlayLayer.js";
import { Portal } from "../platform/PortalProvider";
import { usePresence } from "../platform/usePresence.js";
import { useResponsive } from "../platform/useResponsive.js";
import { noOutline } from "../platform/web.js";
import { getShadowStyle } from "../theme/shadowStyle.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { PageTheme } from "../theme/ThemeRegion.js";
import { leaving } from "./overlayParts.js";
const popoverSize = { minWidth: 240, maxHeight: 336 };
/** Opens upward when there is less room than this below, and more above. */
const comfortableHeight = 240;
const viewportMargin = 12;
const anchorGap = 4;
/**
 * A panel under its anchor, or over it when there is more room above. `Popover` is the
 * public one.
 */
export const PopoverPanel = (props) => (_jsx(PageTheme, { children: _jsx(Panel, { ...props }) }));
const Panel = ({ visible, onClose, name, anchor, slot, testID, size, align = "start", measureKey, children, }) => {
    const { minWidth, maxHeight } = { ...popoverSize, ...size };
    const styles = useStyles();
    const { width, height } = useResponsive();
    const containerRef = useRef(null);
    const { mounted, progress } = usePresence(visible);
    const { motion } = useTheme();
    const [rect, setRect] = useState(null);
    useLayoutEffect(() => {
        if (!visible)
            return;
        anchor.current?.measureInWindow((x, y, anchorWidth, anchorHeight) => setRect({ x, y, width: anchorWidth, height: anchorHeight }));
    }, [visible, anchor, width, height, measureKey]);
    if (!mounted || !rect)
        return null;
    const below = height - (rect.y + rect.height) - anchorGap - viewportMargin;
    const above = rect.y - anchorGap - viewportMargin;
    const opensUp = below < Math.max(comfortableHeight, size?.maxHeight ?? 0) && above > below;
    const panelWidth = Math.min(Math.max(rect.width, minWidth), width - viewportMargin * 2);
    const left = Math.min(Math.max(align === "end" ? rect.x + rect.width - panelWidth : rect.x, viewportMargin), width - panelWidth - viewportMargin);
    return (_jsxs(Portal, { children: [_jsx(Pressable, { "aria-hidden": true, tabIndex: -1, onPress: onClose, style: [styles.backdrop, !visible && leaving], testID: "overlay-backdrop" }), _jsxs(Animated.View, { style: [
                    styles.popover,
                    {
                        left,
                        width: panelWidth,
                        maxHeight: Math.min(maxHeight, opensUp ? above : below),
                        opacity: progress,
                        // It grows out of the control that opened it.
                        transformOrigin: `${align === "end" ? "right" : "left"} ${opensUp ? "bottom" : "top"}`,
                        transform: [
                            {
                                translateY: progress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [
                                        opensUp ? motion.distance.slide : -motion.distance.slide,
                                        0,
                                    ],
                                }),
                            },
                            {
                                scale: progress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [motion.scale.popover, 1],
                                }),
                            },
                        ],
                    },
                    opensUp
                        ? { bottom: height - rect.y + anchorGap }
                        : { top: rect.y + rect.height + anchorGap },
                    !visible && leaving,
                ], children: [_jsx(OverlayLayer, { visible: visible, onDismiss: onClose, containerRef: containerRef }), _jsx(View, { ref: containerRef, role: "dialog", "aria-label": name, tabIndex: -1, testID: testID, style: slot(styles.content), children: children })] })] }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, shadows }) => ({
    backdrop: { ...StyleSheet.absoluteFill, cursor: "auto" },
    popover: { position: "absolute" },
    content: {
        backgroundColor: colors.surfaceRaised,
        borderColor: colors.borderStrong,
        borderRadius: radii.lg,
        borderWidth: borders.width,
        ...getShadowStyle(shadows.lg),
        flexShrink: 1,
        ...noOutline,
        overflow: "hidden",
    },
}));
