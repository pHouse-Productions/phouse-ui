"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import PanelLeftClose from "lucide-react-native/icons/panel-left-close";
import PanelLeftOpen from "lucide-react-native/icons/panel-left-open";
import X from "lucide-react-native/icons/x";
import { useEffect, useEffectEvent, useRef, } from "react";
import { Animated, StyleSheet, View, } from "react-native";
import { OverlayLayer } from "../platform/OverlayLayer.js";
import { Portal } from "../platform/PortalProvider";
import { useControllableState } from "../platform/useControllableState.js";
import { padForInsets, useInsets } from "../platform/useInsets.js";
import { usePresence } from "../platform/usePresence.js";
import { useResponsive } from "../platform/useResponsive.js";
import { noOutline, webProps } from "../platform/web.js";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useSlots } from "../theme/slots.js";
import { getShadowStyle } from "../theme/shadowStyle.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { ThemeRegion } from "../theme/ThemeRegion.js";
import { getDensityScale } from "../tokens/density.js";
import { breakpoints } from "../tokens/scales.js";
import { AppShellContext } from "./appShellContext.js";
import { AppShellMenuButton } from "./AppShellMenuButton.js";
import { IconButton } from "./IconButton.js";
import { Backdrop, leaving } from "./overlayParts.js";
import { SideMenu, useRailTransition } from "./SideMenu.js";
import { resolveShellLayout } from "./sideMenuModel.js";
import { Text } from "./Text.js";
const sidebarWidth = 248;
const railWidth = 64;
const drawerWidth = 300;
/** App frame with a sidebar on wide screens and a hamburger menu on narrow ones. */
export const AppShell = ({ children, mode = "responsive", sidebarBreakpoint = breakpoints.desktop, hideTopBar = false, chromeDataSet, title, actions, open, defaultOpen = false, onOpenChange, closeOnSelect = true, dismissKeyboardOnOpen, collapsible = false, collapsed, defaultCollapsed = false, onCollapsedChange, onSelectItem, styles: slotStyles, style, menuStyles, ...menuProps }) => {
    const styles = useStyles();
    const slot = useSlots("AppShell", slotStyles);
    const menu = { ...menuProps, onSelectItem, styles: menuStyles };
    const insets = useInsets();
    const { width, touch } = useResponsive();
    const drawer = useDisclosure({
        isOpen: open,
        defaultOpen,
        onOpenChange,
        closeOnEscape: false, // OverlayLayer does this with the focus trap.
        dismissKeyboardOnOpen,
    });
    const [isCollapsed, setCollapsed] = useControllableState(collapsed, defaultCollapsed, onCollapsedChange);
    const layout = resolveShellLayout(mode, width >= sidebarBreakpoint);
    const hasSidebar = layout === "sidebar";
    const hasTopBar = !hideTopBar && (!hasSidebar || Boolean(title) || Boolean(actions));
    const isRail = collapsible && isCollapsed;
    const inDrawer = (action) => () => {
        if (!hasSidebar)
            action();
    };
    const shell = {
        mode: layout,
        collapsed: hasSidebar && isRail,
        drawerOpen: !hasSidebar && drawer.isOpen,
        openDrawer: inDrawer(drawer.open),
        closeDrawer: inDrawer(drawer.close),
        toggleDrawer: inDrawer(drawer.toggle),
        toggleCollapsed: () => {
            if (hasSidebar && collapsible)
                setCollapsed(!isRail);
        },
        triggerProps: drawer.getTriggerProps(),
    };
    const chromeProps = chromeDataSet && webProps({ dataSet: chromeDataSet });
    // A drawer left open must not reappear when the window narrows again.
    const closeForSidebar = useEffectEvent(() => {
        if (drawer.isOpen)
            drawer.close();
    });
    useEffect(() => {
        if (hasSidebar)
            closeForSidebar();
    }, [hasSidebar]);
    return (_jsx(AppShellContext.Provider, { value: shell, children: _jsxs(View, { style: slot("root", styles.shell, style), children: [hasSidebar ? (_jsx(Sidebar, { isRail: isRail, slot: slot, chromeProps: chromeProps, children: _jsx(SideMenu, { ...menu, collapsed: isRail, headerAction: collapsible && (_jsx(IconButton, { icon: isRail ? PanelLeftOpen : PanelLeftClose, "aria-label": isRail ? "Expand navigation" : "Collapse navigation", "aria-expanded": !isRail, onPress: () => setCollapsed(!isRail), testID: "app-shell-collapse" })) }) })) : (_jsx(MenuDrawer, { drawer: drawer, slot: slot, chromeProps: chromeProps, children: _jsx(AppShellContext.Provider, { value: shell, children: _jsx(SideMenu, { ...menu, roomy: true, onSelectItem: (item) => {
                                onSelectItem?.(item);
                                if (closeOnSelect)
                                    drawer.close();
                            }, headerAction: _jsx(IconButton, { icon: X, size: touch ? "md" : "lg", "aria-label": "Close navigation menu", onPress: drawer.close, testID: "app-shell-close" }) }) }) })), _jsxs(View, { style: styles.column, children: [hasTopBar && (_jsxs(TopBar, { hasSidebar: hasSidebar, slot: slot, chromeProps: chromeProps, children: [_jsx(AppShellMenuButton, { style: styles.menuButton }), _jsx(View, { style: styles.title, children: title && (_jsx(Text, { variant: "label", numberOfLines: 1, testID: "app-shell-title", style: slot("title"), children: title })) }), actions] })), _jsx(View, { role: "main", style: padForInsets(slot("main", styles.main), {
                                top: hasTopBar ? 0 : insets.top,
                            }), children: children })] })] }) }));
};
const Sidebar = (props) => (_jsx(ThemeRegion, { name: "menu", children: _jsx(SidebarFrame, { ...props }) }));
const SidebarFrame = ({ isRail, slot, chromeProps, children, }) => {
    const styles = useStyles();
    const insets = useInsets();
    const { isRail: isSettledRail, labels } = useRailTransition(isRail);
    const getFrame = (rail) => StyleSheet.flatten(padForInsets(slot(["sidebar", !rail && "sidebarExpanded"], [
        styles.sidebar,
        { width: (rail ? railWidth : sidebarWidth) + insets.left },
    ]), { ...insets, right: 0 })) ?? {};
    const wide = getFrame(false);
    const narrow = getFrame(true);
    // A theme may set another width. One that is not in pixels just changes.
    const canGlide = typeof wide.width === "number" && typeof narrow.width === "number";
    return (_jsx(Animated.View, { ...chromeProps, testID: "app-shell-sidebar", style: [
            isRail ? narrow : wide,
            canGlide && {
                width: labels.interpolate({
                    inputRange: [0, 1],
                    outputRange: [Number(narrow.width), Number(wide.width)],
                    // A bouncy curve may open too far, but never pinches the rail.
                    extrapolateLeft: "clamp",
                }),
            },
        ], children: _jsx(View, { style: styles.sidebarClip, children: _jsx(View, { style: [
                    styles.sidebarContent,
                    canGlide && !isSettledRail && { width: getInnerWidth(wide) },
                ], children: children }) }) }));
};
/** The room inside a box with a width in pixels. */
const getInnerWidth = (box) => {
    const pick = (...sizes) => Number(sizes.find((size) => typeof size === "number") ?? 0);
    return (Number(box.width) -
        pick(box.borderLeftWidth, box.borderWidth) -
        pick(box.borderRightWidth, box.borderWidth) -
        pick(box.paddingLeft, box.paddingHorizontal, box.padding) -
        pick(box.paddingRight, box.paddingHorizontal, box.padding));
};
const TopBar = (props) => (_jsx(ThemeRegion, { name: "topBar", children: _jsx(TopBarFrame, { ...props }) }));
const TopBarFrame = ({ hasSidebar, slot, chromeProps, children, }) => {
    const styles = useStyles();
    const insets = useInsets();
    return (_jsx(View, { ...chromeProps, role: "banner", 
        // Padding keeps the bar's surface and hairline edge to edge.
        style: padForInsets(slot("topBar", [
            styles.topBar,
            hasSidebar ? styles.topBarWide : styles.topBarNarrow,
        ]), {
            top: insets.top,
            right: insets.right,
            left: hasSidebar ? 0 : insets.left,
        }), children: children }));
};
const MenuDrawer = ({ drawer, slot, chromeProps, children, }) => {
    const styles = useStyles();
    const containerRef = useRef(null);
    const { mounted, progress } = usePresence(drawer.isOpen, {
        enter: "slow",
    });
    if (!mounted)
        return null;
    return (_jsxs(Portal, { children: [_jsx(Backdrop, { progress: progress, visible: drawer.isOpen, onPress: drawer.close, style: slot("backdrop"), webAttributes: chromeProps }), _jsxs(Animated.View, { ...chromeProps, style: [
                    styles.drawer,
                    {
                        transform: [
                            {
                                translateX: progress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [-drawerWidth, 0],
                                    extrapolateRight: "clamp",
                                }),
                            },
                        ],
                    },
                    !drawer.isOpen && leaving,
                ], children: [_jsx(OverlayLayer, { visible: drawer.isOpen, onDismiss: drawer.close, containerRef: containerRef }), _jsx(DrawerFrame, { ...drawer.getOverlayProps({
                            role: "dialog",
                            modal: true,
                            "aria-label": "Navigation menu",
                        }), ref: containerRef, slot: slot, children: children })] })] }));
};
const DrawerFrame = (props) => (_jsx(ThemeRegion, { name: "menu", children: _jsx(DrawerPanel, { ...props }) }));
const DrawerPanel = ({ slot, children, ...props }) => {
    const styles = useStyles();
    const insets = useInsets();
    return (_jsx(View, { ...props, testID: "app-shell-drawer", style: padForInsets(slot("drawer", styles.drawerPanel), {
            ...insets,
            right: 0,
        }), children: children }));
};
const useStyles = createThemedStyles(({ borders, colors, density, shadows, spacing }) => ({
    shell: { backgroundColor: colors.canvas, flex: 1, flexDirection: "row" },
    sidebar: {
        backgroundColor: colors.surface,
        borderRightColor: colors.border,
        borderRightWidth: borders.width,
        flexShrink: 0,
    },
    sidebarClip: { flex: 1, minHeight: 0, overflow: "hidden" },
    sidebarContent: { flex: 1, minHeight: 0 },
    column: { flex: 1, minWidth: 0 },
    topBar: {
        alignItems: "center",
        backgroundColor: colors.surface,
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
        flexDirection: "row",
        gap: spacing.sm,
        minHeight: getDensityScale(density).bar,
        paddingVertical: spacing.xs,
    },
    topBarWide: { paddingLeft: spacing.xxl, paddingRight: spacing.lg },
    topBarNarrow: { paddingLeft: spacing.xs, paddingRight: spacing.lg },
    // The bar has its own narrow padding.
    menuButton: { marginHorizontal: 0 },
    title: { flex: 1, minWidth: 0 },
    main: { flex: 1, minHeight: 0, minWidth: 0 },
    drawer: {
        bottom: 0,
        left: 0,
        maxWidth: drawerWidth,
        position: "absolute",
        top: 0,
        width: "84%",
    },
    drawerPanel: {
        backgroundColor: colors.surfaceRaised,
        borderRightColor: colors.border,
        borderRightWidth: borders.width,
        ...getShadowStyle(shadows.lg),
        flex: 1,
        ...noOutline,
    },
}));
