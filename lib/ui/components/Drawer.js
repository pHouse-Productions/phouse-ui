"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useRef, useState } from "react";
import { Animated, KeyboardAvoidingView, ScrollView, View, } from "react-native";
import { keyboardScrollProps, useKeyboardVisible } from "../keyboard/keyboard.js";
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
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { PageTheme } from "../theme/ThemeRegion.js";
import { getDensityScale } from "../tokens/density.js";
import { GuardedPanel, PlainSheet, } from "./BottomSheet.js";
import { ExpandButton } from "./drawerExpand.js";
import { Backdrop, leaving, OverlayFooter, OverlayHeader, } from "./overlayParts.js";
const drawerWidth = 460;
/** Slides over from the right on wide screens; a bottom sheet on phones. */
export const Drawer = ({ expandable = false, expanded, defaultExpanded = false, onExpandedChange, onExpand, expandHref, expandLabel, collapseLabel, ...props }) => {
    const { isWide } = useResponsive();
    return (_jsx(GuardedPanel, { ...props, render: (plain) => isWide ? (_jsx(PageTheme, { children: _jsx(SidePanel, { ...plain, expand: {
                    expandable,
                    expanded,
                    defaultExpanded,
                    onExpandedChange,
                    onExpand,
                    expandHref,
                    expandLabel,
                    collapseLabel,
                } }) })) : (_jsx(PlainSheet, { ...plain })) }));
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
const OpenPanel = ({ visible, title, description, headerAccessory, children, footer, scrollable = true, hideHeader = false, styles: slotStyles, style, expand: { expandable = false, expanded, defaultExpanded = false, onExpandedChange, ...expandAction }, disclosure: { close, getOverlayProps }, insets, progress, }) => {
    const styles = useStyles();
    const slot = useSlots("Drawer", slotStyles);
    const { width: windowWidth } = useResponsive();
    const isKeyboardVisible = useKeyboardVisible();
    const containerRef = useRef(null);
    const [ownExpanded, setOwnExpanded] = useControllableState(expanded, defaultExpanded, onExpandedChange);
    // Content with its own header, such as a RecordDetailView, may decide instead.
    const [claimed, claim] = useState(null);
    const width = claimed ?? {
        expanded: ownExpanded,
        setExpanded: setOwnExpanded,
    };
    const isExpanded = width.expanded;
    const hasButton = expandable && !hideHeader;
    const widthTransition = useCssTransition("width", "normal");
    return (_jsxs(_Fragment, { children: [_jsx(Backdrop, { progress: progress, visible: visible, onPress: close, style: slot("backdrop") }), _jsxs(Animated.View, { style: [
                    styles.motion,
                    widthTransition,
                    isExpanded && styles.motionExpanded,
                    {
                        transform: [
                            {
                                translateX: progress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [isExpanded ? windowWidth : drawerWidth, 0],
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
                            }), ref: containerRef, testID: "side-drawer", style: padForInsets([
                                slot("root", styles.panel, style),
                                isExpanded && styles.panelExpanded,
                            ], {
                                top: insets.top,
                                right: insets.right,
                                bottom: isKeyboardVisible ? 0 : insets.bottom,
                                left: isExpanded ? insets.left : 0,
                            }), children: [!hideHeader && (_jsx(OverlayHeader, { title: title, description: description, accessory: headerAccessory, expandButton: hasButton && _jsx(ExpandButton, { ...expandAction, ...width }), onClose: close, slot: slot })), _jsx(DrawerFrameContext.Provider, { value: { ...expandAction, ...width, hasButton, claim }, children: _jsx(KeyboardFrameContext.Provider, { value: movingKeyboardFrame, children: scrollable ? (_jsx(ScrollView, { style: styles.body, contentContainerStyle: slot("body", styles.bodyContent), ...keyboardScrollProps, children: children })) : (_jsx(View, { style: slot("body", styles.body), children: children })) }) }), footer && _jsx(OverlayFooter, { slot: slot, children: footer })] }) })] })] }));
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
