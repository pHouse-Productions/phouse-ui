"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useContext, useLayoutEffect, useRef, useState } from "react";
import { Animated, KeyboardAvoidingView, ScrollView, View, } from "react-native";
import { keyboardScrollProps, useKeyboardLift, useKeyboardVisible, } from "../keyboard/keyboard.js";
import { KeyboardFrameContext, movingKeyboardFrame, } from "../keyboard/KeyboardFrame.js";
import { DrawerFrameContext, } from "../platform/DrawerFrame.js";
import { OverlayLayer } from "../platform/OverlayLayer.js";
import { Portal } from "../platform/PortalProvider";
import { padForInsets, useInsets } from "../platform/useInsets.js";
import { useControllableState } from "../platform/useControllableState.js";
import { useCssTransition } from "../platform/useMotion.js";
import { usePresence } from "../platform/usePresence.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, noOutline } from "../platform/web.js";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useSlots } from "../theme/slots.js";
import { getShadowStyle } from "../theme/shadowStyle.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { PageTheme } from "../theme/ThemeRegion.js";
import { getDensityScale } from "../tokens/density.js";
import { GuardedPanel, PlainSheet, } from "./BottomSheet.js";
import { ExpandButton } from "./drawerExpand.js";
import { Backdrop, leaving, OverlayDock, OverlayHeader } from "./overlayParts.js";
import { Presence } from "./Presence.js";
const drawerWidth = 460;
/** Slides over from the right on wide screens; a bottom sheet on phones. */
export const Drawer = ({ width = drawerWidth, docked = false, expandable = false, expanded, defaultExpanded = false, onExpandedChange, onExpand, expandHref, expandLabel, collapseLabel, ...props }) => {
    const { isWide } = useResponsive();
    const expand = {
        expandable,
        expanded,
        defaultExpanded,
        onExpandedChange,
        onExpand,
        expandHref,
        expandLabel,
        collapseLabel,
    };
    return (_jsx(GuardedPanel, { ...props, render: (plain) => isWide ? (docked ? (_jsx(DockedPanel, { ...plain, width: width, expand: expand })) : (_jsx(PageTheme, { children: _jsx(SidePanel, { ...plain, width: width, expand: expand }) }))) : (_jsx(PlainSheet, { ...plain })) }));
};
const useDrawerExpand = ({ expandable = false, expanded, defaultExpanded = false, onExpandedChange, ...expandAction }) => {
    const [ownExpanded, setOwnExpanded] = useControllableState(expanded, defaultExpanded, onExpandedChange);
    const [claimed, claim] = useState(null);
    return {
        expandable,
        expandAction,
        width: claimed ?? { expanded: ownExpanded, setExpanded: setOwnExpanded },
        claim,
    };
};
const DrawerBody = ({ plain, onClose, slot, frame, }) => {
    const styles = useStyles();
    const { expandable, expandAction, width, claim } = frame;
    const hasButton = expandable && !plain.hideHeader;
    return (_jsxs(_Fragment, { children: [!plain.hideHeader && (_jsx(OverlayHeader, { title: plain.title, description: plain.description, accessory: plain.headerAccessory, expandButton: hasButton && _jsx(ExpandButton, { ...expandAction, ...width }), onClose: onClose, slot: slot })), _jsx(DrawerFrameContext.Provider, { value: { ...expandAction, ...width, hasButton, claim }, children: _jsx(KeyboardFrameContext.Provider, { value: movingKeyboardFrame, children: plain.scrollable !== false ? (_jsx(ScrollView, { ref: plain.scrollRef, scrollEnabled: plain.scrollEnabled ?? true, style: styles.body, contentContainerStyle: slot("body", styles.bodyContent), ...keyboardScrollProps, children: plain.children })) : (_jsx(View, { style: slot("body", styles.body), children: plain.children })) }) }), _jsx(OverlayDock, { footer: plain.footer, noticeTray: plain.noticeTray, footerDock: plain.footerDock, slot: slot, name: "drawer" })] }));
};
const SidePanel = (props) => {
    const { visible, onClose, dismissKeyboardOnOpen, id } = props;
    const disclosure = useDisclosure({
        id,
        isOpen: visible,
        onOpenChange: (open) => {
            if (!open)
                onClose();
        },
        closeOnEscape: false, // OverlayLayer does this with the focus trap.
        dismissKeyboardOnOpen,
    });
    // Read here, because a phone draws the panel at the root of the app.
    const insets = useInsets();
    const { mounted, progress } = usePresence(visible, { enter: "slow" });
    if (!mounted)
        return null;
    return (_jsx(Portal, { children: _jsx(OpenPanel, { ...props, disclosure: disclosure, insets: insets, progress: progress }) }));
};
/** Goes away with the closed drawer, so the next opening starts at its first width. */
const OpenPanel = (props) => {
    const { visible, width: panelWidth, title, styles: slotStyles, style, expand, disclosure: { close, getOverlayProps }, insets, progress, } = props;
    const styles = useStyles();
    const slot = useSlots("Drawer", slotStyles);
    const { width: windowWidth } = useResponsive();
    const isKeyboardVisible = useKeyboardVisible();
    const containerRef = useRef(null);
    const frame = useDrawerExpand(expand);
    const isExpanded = frame.width.expanded;
    const widthTransition = useCssTransition("width", "normal");
    return (_jsxs(_Fragment, { children: [_jsx(Backdrop, { progress: progress, visible: visible, onPress: close, style: slot("backdrop") }), _jsxs(Animated.View, { style: [
                    styles.motion,
                    { width: panelWidth },
                    widthTransition,
                    isExpanded && styles.motionExpanded,
                    {
                        transform: [
                            {
                                translateX: progress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [isExpanded ? windowWidth : panelWidth, 0],
                                    // Past its place it would leave a gap at the edge.
                                    extrapolateRight: "clamp",
                                }),
                            },
                        ],
                    },
                    !visible && leaving,
                ], children: [_jsx(OverlayLayer, { visible: visible, onDismiss: close, containerRef: containerRef }), _jsx(KeyboardAvoidingView, { behavior: isWeb ? undefined : "padding", style: styles.avoid, children: _jsx(View, { ...getOverlayProps({
                                role: "dialog",
                                modal: true,
                                "aria-label": title,
                            }), ref: containerRef, testID: "side-drawer", style: padForInsets([
                                slot("root", styles.panel, style),
                                isExpanded && styles.panelExpanded,
                            ], {
                                top: insets.top,
                                right: insets.right,
                                bottom: isKeyboardVisible ? 0 : insets.bottom,
                                left: isExpanded ? insets.left : 0,
                            }), children: _jsx(DrawerBody, { plain: props, onClose: close, slot: slot, frame: frame }) }) })] })] }));
};
const DockedPanel = (props) => {
    const styles = useStyles();
    const { motion } = useTheme();
    const [frameExpanded, setFrameExpanded] = useState(false);
    const widthTransition = useCssTransition("width", "normal");
    return (_jsx(Presence, { visible: props.visible, duration: "slow", from: {
            opacity: 0,
            translateX: Math.min(props.width, motion.distance.slide * 6),
        }, style: [
            styles.dockedMotion,
            widthTransition,
            { width: props.width },
            frameExpanded && styles.dockedExpanded,
            !props.visible && styles.dockedLeaving,
        ], children: _jsx(DockedContent, { ...props, onFrameExpanded: setFrameExpanded }) }));
};
const DockedContent = (props) => {
    const styles = useStyles();
    const slot = useSlots("Drawer", props.styles);
    const frame = useDrawerExpand(props.expand);
    const isExpanded = frame.width.expanded;
    const insets = useInsets();
    const containerRef = useRef(null);
    const { isVisible, lift } = useKeyboardLift(containerRef);
    const outer = useContext(KeyboardFrameContext);
    const bottom = outer ? 0 : isVisible ? lift : insets.bottom;
    useLayoutEffect(() => {
        props.onFrameExpanded(isExpanded);
        return () => props.onFrameExpanded(false);
    }, [isExpanded, props.onFrameExpanded]);
    return (_jsx(View, { ref: containerRef, role: "complementary", "aria-label": props.title, testID: "docked-drawer", style: padForInsets([
            slot("root", styles.dockedPanel, props.style),
            isExpanded && styles.panelExpanded,
        ], { bottom }), children: _jsx(DrawerBody, { plain: props, onClose: props.onClose, slot: slot, frame: frame }) }));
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
    motionExpanded: { width: "100%" },
    dockedMotion: { flexShrink: 0, maxWidth: "100%", minHeight: 0 },
    dockedLeaving: { bottom: 0, position: "absolute", right: 0, top: 0 },
    dockedExpanded: {
        bottom: 0,
        left: 0,
        position: "absolute",
        right: 0,
        top: 0,
        width: "100%",
        zIndex: 10,
    },
    dockedPanel: {
        backgroundColor: colors.surfaceRaised,
        borderLeftColor: colors.border,
        borderLeftWidth: borders.width,
        flex: 1,
        minHeight: 0,
        ...noOutline,
    },
    // It touches every edge of the window, so it needs no edge of its own.
    panelExpanded: {
        borderLeftWidth: 0,
        borderRadius: 0,
        maxWidth: "100%",
        width: "100%",
        ...getShadowStyle(shadows.none),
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
