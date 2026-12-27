"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef } from "react";
import { Animated, KeyboardAvoidingView, ScrollView, View, } from "react-native";
import { keyboardScrollProps, useKeyboardVisible } from "../keyboard/keyboard.js";
import { KeyboardFrameContext, movingKeyboardFrame, } from "../keyboard/KeyboardFrame.js";
import { OverlayLayer } from "../platform/OverlayLayer.js";
import { Portal } from "../platform/PortalProvider";
import { padForInsets, useInsets } from "../platform/useInsets.js";
import { usePresence } from "../platform/usePresence.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, noOutline } from "../platform/web.js";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useSlots } from "../theme/slots.js";
import { getShadowStyle } from "../theme/shadowStyle.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { PageTheme } from "../theme/ThemeRegion.js";
import { getDensityScale } from "../tokens/density.js";
import { GuardedPanel, PlainSheet, } from "./BottomSheet.js";
import { Backdrop, leaving, OverlayFooter, OverlayHeader, } from "./overlayParts.js";
const drawerWidth = 460;
/** Slides over from the right on wide screens; a bottom sheet on phones. */
export const Drawer = (props) => {
    const { isWide } = useResponsive();
    return (_jsx(GuardedPanel, { ...props, render: (plain) => isWide ? (_jsx(PageTheme, { children: _jsx(SidePanel, { ...plain }) })) : (_jsx(PlainSheet, { ...plain })) }));
};
const SidePanel = ({ visible, onClose, title, description, headerAccessory, children, footer, scrollable = true, hideHeader = false, dismissKeyboardOnOpen, id, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("Drawer", slotStyles);
    const { close, getOverlayProps } = useDisclosure({
        id,
        isOpen: visible,
        onOpenChange: (open) => {
            if (!open)
                onClose();
        },
        closeOnEscape: false, // OverlayLayer does this with the focus trap.
        dismissKeyboardOnOpen,
    });
    const insets = useInsets();
    const isKeyboardVisible = useKeyboardVisible();
    const containerRef = useRef(null);
    const { mounted, progress } = usePresence(visible, { enter: "slow" });
    if (!mounted)
        return null;
    return (_jsxs(Portal, { children: [_jsx(Backdrop, { progress: progress, visible: visible, onPress: close, style: slot("backdrop") }), _jsxs(Animated.View, { style: [
                    styles.motion,
                    {
                        transform: [
                            {
                                translateX: progress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [drawerWidth, 0],
                                    // Past its place it would leave a gap at the edge.
                                    extrapolateRight: "clamp",
                                }),
                            },
                        ],
                    },
                    !visible && leaving,
                ], children: [_jsx(OverlayLayer, { visible: visible, onDismiss: close, containerRef: containerRef }), _jsx(KeyboardAvoidingView, { behavior: isWeb ? undefined : "padding", style: styles.avoid, children: _jsxs(View, { ...getOverlayProps({
                                role: "dialog",
                                modal: true,
                                "aria-label": title,
                            }), ref: containerRef, testID: "side-drawer", style: padForInsets(slot("root", styles.panel, style), {
                                top: insets.top,
                                right: insets.right,
                                bottom: isKeyboardVisible ? 0 : insets.bottom,
                            }), children: [!hideHeader && (_jsx(OverlayHeader, { title: title, description: description, accessory: headerAccessory, onClose: close, slot: slot })), _jsx(KeyboardFrameContext.Provider, { value: movingKeyboardFrame, children: scrollable ? (_jsx(ScrollView, { style: styles.body, contentContainerStyle: slot("body", styles.bodyContent), ...keyboardScrollProps, children: children })) : (_jsx(View, { style: slot("body", styles.body), children: children })) }), footer && _jsx(OverlayFooter, { slot: slot, children: footer })] }) })] })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, shadows, spacing }) => ({
    motion: {
        bottom: 0,
        maxWidth: "100%",
        position: "absolute",
        right: 0,
        top: 0,
        width: drawerWidth,
    },
    panel: {
        backgroundColor: colors.surfaceRaised,
        borderLeftColor: colors.border,
        borderLeftWidth: borders.width,
        ...getShadowStyle(shadows.lg),
        flex: 1,
        ...noOutline,
    },
    avoid: { flex: 1 },
    body: { flex: 1, minHeight: 0 },
    bodyContent: {
        paddingBottom: getDensityScale(density).space(spacing.xl),
        paddingHorizontal: getDensityScale(density).space(spacing.xl),
    },
}));
