"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { Animated, KeyboardAvoidingView, PanResponder, ScrollView, StyleSheet, View, } from "react-native";
import { keyboardScrollProps, useKeyboardVisible } from "../keyboard/keyboard.js";
import { KeyboardFrameContext, movingKeyboardFrame, } from "../keyboard/KeyboardFrame.js";
import { OverlayLayer } from "../platform/OverlayLayer.js";
import { Portal } from "../platform/PortalProvider";
import { padForInsets, useInsets } from "../platform/useInsets.js";
import { usePresence } from "../platform/usePresence.js";
import { useMove } from "../platform/useMotion.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webStyle, noOutline } from "../platform/web.js";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useSlots } from "../theme/slots.js";
import { getShadowStyle } from "../theme/shadowStyle.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { PageTheme } from "../theme/ThemeRegion.js";
import { getDensityScale } from "../tokens/density.js";
import { DiscardDialog } from "./DiscardDialog.js";
import { Backdrop, leaving, OverlayDock, OverlayHeader, } from "./overlayParts.js";
import { useDiscardGuard } from "./useDiscardGuard.js";
const dismissDistance = 96;
/** Leaves a strip of the page in view, so a full sheet still reads as one. */
const fullSheetGap = 12;
export const BottomSheet = (props) => (_jsx(GuardedPanel, { ...props, render: (plain) => _jsx(PlainSheet, { ...plain }) }));
/** A sheet that never asks before it closes. */
export const PlainSheet = (props) => (_jsx(PageTheme, { children: _jsx(Sheet, { ...props }) }));
/** Asks before unsaved changes go, whichever kind of panel holds them. */
export const GuardedPanel = ({ dirty, dirtyMessage, confirmDiscard, onClose, render, ...props }) => {
    const { visible } = props;
    const guard = useDiscardGuard({ visible, onClose, dirty, confirmDiscard });
    return (_jsxs(_Fragment, { children: [render({ ...props, onClose: guard.requestClose }), _jsx(DiscardDialog, { ...guard.dialogProps, description: dirtyMessage })] }));
};
const Sheet = ({ visible, onClose, title, description, headerAccessory, children, footer, noticeTray, footerDock, scrollRef, scrollEnabled = true, scrollable = true, hideHeader = false, size = "content", dismissKeyboardOnOpen, id, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("BottomSheet", slotStyles);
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
    const { height } = useResponsive();
    const full = size === "full";
    const containerRef = useRef(null);
    const { mounted, progress } = usePresence(visible, { spring: true });
    const [drag] = useState(() => new Animated.Value(0));
    const { motion } = useTheme();
    const move = useMove();
    const latest = useRef({ close, move });
    useEffect(() => {
        latest.current = { close, move };
    });
    useEffect(() => {
        // It opens in place, and leaves from where someone let go of it.
        if (visible)
            drag.setValue(0);
        else
            drag.stopAnimation();
    }, [visible, drag]);
    // One responder for the sheet's life, so a render mid-drag keeps the gesture.
    const [handlePan] = useState(() => {
        const settle = () => latest.current.move(drag, 0, { spring: true, pixels: true }).start();
        return PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onPanResponderMove: (_, gesture) => drag.setValue(Math.max(0, gesture.dy)),
            onPanResponderRelease: (_, gesture) => {
                if (gesture.dy > dismissDistance || gesture.vy > 0.8)
                    latest.current.close();
                settle();
            },
            onPanResponderTerminationRequest: () => false,
            onPanResponderTerminate: settle,
        });
    });
    if (!mounted)
        return null;
    const entrance = progress.interpolate({
        inputRange: [0, 1, 1.25],
        // A bouncy spring lifts the sheet a little, whatever its height.
        outputRange: [height, 0, -motion.distance.toast],
        extrapolateRight: "clamp",
    });
    const panelStyle = slot("root", [styles.panel, full && styles.full], style);
    const { backgroundColor } = StyleSheet.flatten(panelStyle) ?? {};
    return (_jsxs(Portal, { children: [_jsx(Backdrop, { progress: progress, visible: visible, onPress: close, style: slot("backdrop") }), _jsx(KeyboardAvoidingView, { behavior: isWeb ? undefined : "padding", style: styles.frame, children: _jsxs(Animated.View, { style: [
                        styles.motion,
                        full
                            ? { height: height - insets.top - fullSheetGap }
                            : { maxHeight: height * 0.9 - insets.top },
                        {
                            transform: [{ translateY: Animated.add(entrance, drag) }],
                        },
                        !visible && leaving,
                    ], children: [_jsx(OverlayLayer, { visible: visible, onDismiss: close, containerRef: containerRef }), _jsx(View, { style: [styles.underlay, { backgroundColor }] }), _jsxs(View, { ...getOverlayProps({
                                role: "dialog",
                                modal: true,
                                "aria-label": title,
                            }), ref: containerRef, testID: "bottom-sheet", style: padForInsets(panelStyle, {
                                // The keyboard already covers the Home Indicator.
                                bottom: isKeyboardVisible ? 0 : insets.bottom,
                            }), children: [_jsx(View, { ...handlePan.panHandlers, style: styles.handleArea, children: _jsx(View, { style: slot("handle", styles.handle) }) }), !hideHeader && (_jsx(View, { style: styles.header, children: _jsx(OverlayHeader, { title: title, description: description, accessory: headerAccessory, onClose: close, slot: slot }) })), _jsx(KeyboardFrameContext.Provider, { value: movingKeyboardFrame, children: scrollable ? (_jsx(ScrollView, { ref: scrollRef, scrollEnabled: scrollEnabled, style: [styles.body, full && styles.full], contentContainerStyle: slot("body", styles.bodyContent), ...keyboardScrollProps, children: children })) : (_jsx(View, { style: slot("body", [styles.body, full && styles.full]), children: children })) }), _jsx(OverlayDock, { footer: footer, noticeTray: noticeTray, footerDock: footerDock, slot: slot, name: "drawer" })] })] }) })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, shadows, spacing }) => ({
    frame: {
        ...StyleSheet.absoluteFill,
        alignItems: "center",
        justifyContent: "flex-end",
        pointerEvents: "box-none",
    },
    motion: { flexShrink: 1, maxWidth: 640, width: "100%" },
    underlay: {
        height: 80,
        left: 0,
        position: "absolute",
        right: 0,
        top: "100%",
    },
    panel: {
        backgroundColor: colors.surfaceRaised,
        borderColor: colors.border,
        borderTopLeftRadius: radii.xl,
        borderTopRightRadius: radii.xl,
        borderWidth: borders.width,
        borderBottomWidth: 0,
        ...getShadowStyle(shadows.lg),
        flexShrink: 1,
        ...noOutline,
        overflow: "hidden",
    },
    // Longhands, because `body` sets its own and those beat `flex`.
    full: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minHeight: 0 },
    handleArea: {
        alignItems: "center",
        height: 24,
        justifyContent: "center",
        zIndex: 1, // The header tucks under the handle.
        // A mouse drag that selects text would cancel the gesture.
        ...webStyle({ cursor: "grab", touchAction: "none", userSelect: "none" }),
    },
    handle: {
        backgroundColor: colors.borderStrong,
        borderRadius: radii.full,
        height: 4,
        width: 36,
    },
    header: { marginTop: -getDensityScale(density).space(spacing.lg) },
    body: { flexGrow: 0, flexShrink: 1 },
    bodyContent: {
        paddingBottom: getDensityScale(density).space(spacing.xl),
        paddingHorizontal: getDensityScale(density).space(spacing.xl),
    },
}));
