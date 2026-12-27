"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef } from "react";
import { Animated, KeyboardAvoidingView, ScrollView, StyleSheet, View, } from "react-native";
import { keyboardScrollProps, useKeyboardVisible } from "../keyboard/keyboard.js";
import { KeyboardFrameContext, movingKeyboardFrame, } from "../keyboard/KeyboardFrame.js";
import { Portal } from "../platform/PortalProvider";
import { padForInsets, useInsets } from "../platform/useInsets.js";
import { OverlayLayer } from "../platform/OverlayLayer.js";
import { usePresence } from "../platform/usePresence.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, noOutline } from "../platform/web.js";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useSlots } from "../theme/slots.js";
import { getShadowStyle } from "../theme/shadowStyle.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { PageTheme } from "../theme/ThemeRegion.js";
import { getDensityScale } from "../tokens/density.js";
import { Collapsible } from "./Collapsible.js";
import { Backdrop, leaving, OverlayFooter, OverlayHeader, } from "./overlayParts.js";
const maxWidths = { sm: 440, md: 560, lg: 720, full: 1440 };
/** A dialog that never asks before it closes. `Dialog` adds that. */
export const DialogPanel = (props) => (_jsx(PageTheme, { children: _jsx(Panel, { ...props }) }));
const Panel = ({ visible, onClose, title, description, children, footer, noticeTray, footerDock, scrollRef, scrollEnabled = true, size = "md", busy = false, dismissKeyboardOnOpen, role = "dialog", id, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("Dialog", slotStyles);
    const { motion, spacing } = useTheme();
    const insets = useInsets();
    const { isWide } = useResponsive();
    const isFull = size === "full";
    const coversScreen = isFull && !isWide;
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
    const bottomInset = isKeyboardVisible ? 0 : insets.bottom;
    return (_jsxs(Portal, { children: [_jsx(Backdrop, { progress: progress, visible: visible, onPress: close, style: slot("backdrop") }), _jsx(KeyboardAvoidingView, { behavior: isWeb ? undefined : "padding", style: [
                    styles.frame,
                    coversScreen
                        ? styles.frameCovering
                        : !isFull && {
                            paddingTop: insets.top + spacing.lg,
                            paddingBottom: bottomInset + spacing.lg,
                        },
                ], children: _jsxs(Animated.View, { style: [
                        styles.motion,
                        isFull && styles.motionFull,
                        // A margin, because the keyboard takes over the padding of the frame.
                        isFull &&
                            !coversScreen && {
                            marginTop: insets.top + spacing.xl,
                            marginBottom: bottomInset + spacing.xl,
                        },
                        {
                            maxWidth: coversScreen ? undefined : maxWidths[size],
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
                    ], children: [_jsx(OverlayLayer, { visible: visible, onDismiss: close, containerRef: containerRef }), _jsxs(View, { ...getOverlayProps({ role, modal: true, "aria-label": title }), ref: containerRef, style: coversScreen
                                ? padForInsets(slot("root", [styles.panel, styles.panelCovering], style), { ...insets, bottom: bottomInset })
                                : slot("root", [styles.panel, isFull && styles.fill], style), children: [_jsx(OverlayHeader, { title: title, description: description, onClose: close, closeDisabled: busy, slot: slot }), (children || isFull) && (_jsx(KeyboardFrameContext.Provider, { value: movingKeyboardFrame, children: _jsx(ScrollView, { ref: scrollRef, scrollEnabled: scrollEnabled, style: isFull ? styles.bodyFull : styles.body, contentContainerStyle: slot("body", [
                                            styles.bodyContent,
                                            isFull && styles.bodyContentFull,
                                        ]), ...keyboardScrollProps, children: children }) })), _jsx(Collapsible, { open: Boolean(noticeTray), unmountOnCollapse: true, children: noticeTray && (_jsx(View, { style: slot("noticeTray", styles.noticeTray), testID: "dialog-notice-tray", children: noticeTray })) }), footerDock ? (_jsx(View, { style: slot(["footer", "footerDock"], styles.footerDock), testID: "dialog-footer-dock", children: footerDock })) : (footer && _jsx(OverlayFooter, { slot: slot, children: footer }))] })] }) })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, shadows, spacing }) => ({
    frame: {
        ...StyleSheet.absoluteFill,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: spacing.lg,
        pointerEvents: "box-none",
    },
    frameCovering: { paddingHorizontal: 0 },
    motion: { flexShrink: 1, width: "100%" },
    motionFull: { flexGrow: 1, minHeight: 0 },
    fill: { flex: 1, minHeight: 0 },
    // The screen's own edges are the frame here.
    panelCovering: {
        borderRadius: 0,
        borderWidth: 0,
        flex: 1,
        minHeight: 0,
        ...getShadowStyle(shadows.none),
    },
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
    // Takes what the header and footer leave, so the footer stays at the bottom.
    bodyFull: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minHeight: 0 },
    bodyContentFull: { flexGrow: 1 },
    bodyContent: {
        paddingBottom: getDensityScale(density).space(spacing.xl),
        paddingHorizontal: getDensityScale(density).space(spacing.xl),
    },
    noticeTray: {
        backgroundColor: colors.surfaceSubtle,
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexShrink: 0,
        paddingHorizontal: getDensityScale(density).space(spacing.xl),
        paddingVertical: getDensityScale(density).space(spacing.md),
    },
    footerDock: {
        alignSelf: "stretch",
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexShrink: 0,
        paddingHorizontal: getDensityScale(density).space(spacing.xl),
        paddingVertical: getDensityScale(density).space(spacing.lg),
    },
}));
