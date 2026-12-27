"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef } from "react";
import { Animated, KeyboardAvoidingView, ScrollView, StyleSheet, View, } from "react-native";
import { keyboardScrollProps, useKeyboardVisible } from "../keyboard/keyboard.js";
import { KeyboardFrameContext, movingKeyboardFrame, } from "../keyboard/KeyboardFrame.js";
import { Portal } from "../platform/PortalProvider";
import { useInsets } from "../platform/useInsets.js";
import { OverlayLayer } from "../platform/OverlayLayer.js";
import { usePresence } from "../platform/usePresence.js";
import { isWeb, noOutline } from "../platform/web.js";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useSlots } from "../theme/slots.js";
import { getShadowStyle } from "../theme/shadowStyle.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { PageTheme } from "../theme/ThemeRegion.js";
import { getDensityScale } from "../tokens/density.js";
import { Backdrop, leaving, OverlayFooter, OverlayHeader, } from "./overlayParts.js";
const maxWidths = { sm: 440, md: 560, lg: 720 };
/** A dialog that never asks before it closes. `Dialog` adds that. */
export const DialogPanel = (props) => (_jsx(PageTheme, { children: _jsx(Panel, { ...props }) }));
const Panel = ({ visible, onClose, title, description, children, footer, size = "md", busy = false, dismissKeyboardOnOpen, role = "dialog", id, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("Dialog", slotStyles);
    const { motion, spacing } = useTheme();
    const insets = useInsets();
    const isKeyboardVisible = useKeyboardVisible();
    const containerRef = useRef(null);
    const { mounted, progress } = usePresence(visible);
    const { close, getOverlayProps } = useDisclosure({
        id,
        isOpen: visible,
        onOpenChange: (open) => {
            if (!open && !busy)
                onClose();
        },
        closeOnEscape: false, // OverlayLayer does this with the focus trap.
        dismissKeyboardOnOpen,
    });
    if (!mounted)
        return null;
    return (_jsxs(Portal, { children: [_jsx(Backdrop, { progress: progress, visible: visible, onPress: close, style: slot("backdrop") }), _jsx(KeyboardAvoidingView, { behavior: isWeb ? undefined : "padding", style: [
                    styles.frame,
                    {
                        paddingTop: insets.top + spacing.lg,
                        paddingBottom: (isKeyboardVisible ? 0 : insets.bottom) + spacing.lg,
                    },
                ], children: _jsxs(Animated.View, { style: [
                        styles.motion,
                        {
                            maxWidth: maxWidths[size],
                            opacity: progress,
                            transform: [
                                {
                                    translateY: progress.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [motion.distance.slide, 0],
                                    }),
                                },
                                {
                                    scale: progress.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [motion.scale.dialog, 1],
                                    }),
                                },
                            ],
                        },
                        !visible && leaving,
                    ], children: [_jsx(OverlayLayer, { visible: visible, onDismiss: close, containerRef: containerRef }), _jsxs(View, { ...getOverlayProps({ role, modal: true, "aria-label": title }), ref: containerRef, style: slot("root", styles.panel, style), children: [_jsx(OverlayHeader, { title: title, description: description, onClose: close, closeDisabled: busy, slot: slot }), children && (_jsx(KeyboardFrameContext.Provider, { value: movingKeyboardFrame, children: _jsx(ScrollView, { style: styles.body, contentContainerStyle: slot("body", styles.bodyContent), ...keyboardScrollProps, children: children }) })), footer && _jsx(OverlayFooter, { slot: slot, children: footer })] })] }) })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, shadows, spacing }) => ({
    frame: {
        ...StyleSheet.absoluteFill,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: spacing.lg,
        pointerEvents: "box-none",
    },
    motion: { flexShrink: 1, width: "100%" },
    panel: {
        backgroundColor: colors.surfaceRaised,
        borderColor: colors.border,
        borderRadius: radii.lg,
        borderWidth: borders.width,
        ...getShadowStyle(shadows.lg),
        flexShrink: 1,
        ...noOutline,
        overflow: "hidden",
    },
    body: { flexGrow: 0, flexShrink: 1 },
    bodyContent: {
        paddingBottom: getDensityScale(density).space(spacing.xl),
        paddingHorizontal: getDensityScale(density).space(spacing.xl),
    },
}));
