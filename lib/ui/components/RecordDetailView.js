"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import X from "lucide-react-native/icons/x";
import { useState } from "react";
import { Animated, ScrollView, View } from "react-native";
import { keyboardScrollProps } from "../keyboard/keyboard.js";
import { KeyboardSafeView } from "../keyboard/KeyboardSafeView.js";
import { KeyboardStickyFooter } from "../keyboard/KeyboardStickyFooter.js";
import { useControllableState } from "../platform/useControllableState.js";
import { useToggleValue } from "../platform/useMotion.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { breakpoints, textSize } from "../tokens/scales.js";
import { ActionMenu } from "./ActionMenu.js";
import { Badge } from "./Badge.js";
import { Button } from "./Button.js";
import { useContentExpand } from "./drawerExpand.js";
import { IconButton } from "./IconButton.js";
import { ActionRow } from "./overlayParts.js";
import { ResponsiveGrid, useOwnWidth, } from "./ResponsiveGrid.js";
import { Tabs } from "./Tabs.js";
import { Heading, Text } from "./Text.js";
/**
 * One record: what it is, its key facts and its sections. Use it as a page, or
 * in a `Drawer` with `hideHeader`, `scrollable={false}` and `size="full"`. There it
 * also has a button that widens the drawer to the whole window.
 */
export const RecordDetailView = ({ title, subtitle, status, primaryAction, secondaryActions = [], overflowActions = [], onBack, onClose, metadata = [], metadataColumns = { sm: 2, md: 3, lg: 4 }, tabs = [], tab: controlledTab, defaultTab, onTabChange, children, footer, expandable, expanded, defaultExpanded, onExpandedChange, onExpand, expandHref, expandLabel, collapseLabel, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("RecordDetailView", slotStyles);
    const { width, onLayout } = useOwnWidth();
    const expandButton = useContentExpand({
        expandable,
        expanded,
        defaultExpanded,
        onExpandedChange,
        onExpand,
        expandHref,
        expandLabel,
        collapseLabel,
    });
    const [chosenTab, setTab] = useControllableState(controlledTab, defaultTab ?? tabs[0]?.value, (next) => {
        if (next !== undefined)
            onTabChange?.(next);
    });
    const active = tabs.find(({ value }) => value === chosenTab) ?? tabs[0];
    // A visited tab stays mounted, so an unsaved edit survives a look elsewhere.
    const [visited, setVisited] = useState(new Set());
    if (active && !visited.has(active.value))
        setVisited(new Set([...visited, active.value]));
    const roomy = width >= breakpoints.wide;
    const actions = (primaryAction || secondaryActions.length > 0) && (_jsxs(View, { style: slot("actions", styles.actions), children: [secondaryActions.map((action) => (_jsx(HeaderAction, { action: action, variant: "outline" }, action.label))), primaryAction && (_jsx(HeaderAction, { action: primaryAction, variant: "primary" }))] }));
    const hasIntro = metadata.length > 0 || Boolean(children);
    return (_jsx(KeyboardSafeView, { scrollable: false, style: slot("root", styles.root, style), children: _jsxs(View, { style: styles.fill, onLayout: onLayout, children: [_jsxs(View, { style: slot("header", styles.header), children: [_jsxs(View, { style: styles.headerRow, children: [onBack && (_jsx(IconButton, { icon: ArrowLeft, size: "sm", "aria-label": "Back", onPress: () => onBack() })), _jsxs(View, { style: styles.headerText, children: [_jsxs(View, { style: styles.titleRow, children: [_jsx(Heading, { level: 2, style: slot("title", styles.title), testID: "detail-title", children: title }), status && _jsx(Badge, { tone: status.tone, children: status.label })] }), subtitle && (_jsx(Text, { tone: "muted", style: slot("subtitle", styles.subtitle), children: subtitle }))] }), roomy && actions, overflowActions.length > 0 && (_jsx(ActionMenu, { actions: overflowActions.map(({ variant, ...action }) => ({
                                        ...action,
                                        id: action.label,
                                        destructive: variant === "danger",
                                    })), size: "sm", testID: "detail-more", styles: {
                                        popover: slot("menu"),
                                        item: slot("menuItem"),
                                        itemLabel: slot("menuItemLabel"),
                                    } })), expandButton, onClose && (_jsx(IconButton, { icon: X, size: "sm", "aria-label": "Close", onPress: () => onClose(), testID: "detail-close" }))] }), !roomy && actions] }), _jsxs(ScrollView, { ...keyboardScrollProps, style: styles.fill, stickyHeaderIndices: tabs.length > 0 ? [hasIntro ? 1 : 0] : undefined, children: [hasIntro && (_jsxs(View, { style: styles.intro, children: [metadata.length > 0 && (_jsx(View, { style: slot("metadata"), children: _jsx(ResponsiveGrid, { columns: metadataColumns, measure: "container", children: metadata.map(({ label, value }) => (_jsxs(View, { style: styles.fact, children: [_jsx(Text, { variant: "caption", tone: "subtle", style: slot("metadataLabel"), children: label }), typeof value === "string" ||
                                                    typeof value === "number" ? (_jsx(Text, { tabular: true, style: slot("metadataValue", styles.factValue), children: value })) : (value)] }, label))) }) })), children] })), active && (_jsx(View, { style: slot("tabs", styles.tabs), children: _jsx(Tabs, { "aria-label": `${title} sections`, items: tabs, value: active.value, onValueChange: setTab }) })), active && (_jsx(View, { style: slot("body", styles.body), children: tabs
                                .filter(({ value }) => value === active.value || visited.has(value))
                                .map(({ value, label, content }) => (_jsx(TabPanel, { label: label, active: value === active.value, children: content }, value))) }))] }), footer && (_jsx(KeyboardStickyFooter, { style: slot("footer"), children: _jsx(ActionRow, { children: footer }) }))] }) }));
};
/** Fades in when its tab is chosen. */
const TabPanel = ({ label, active, children, }) => {
    const styles = useStyles();
    // It is in place at first, because the page itself just arrived.
    const opacity = useToggleValue(active, {
        easing: "enter",
        duration: "normal",
    });
    return (_jsx(Animated.View, { role: "tabpanel", "aria-label": label, style: active ? { opacity } : styles.hidden, children: children }));
};
const HeaderAction = ({ action: { label, icon, ...action }, variant, }) => (_jsx(Button, { size: "sm", variant: variant, ...action, leftIcon: icon, children: label }));
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
    const { space } = getDensityScale(density);
    const edge = space(spacing.xl);
    return {
        // The same shade as the drawer or sheet it usually sits in.
        root: { backgroundColor: colors.surfaceRaised },
        fill: { flex: 1, minHeight: 0 },
        header: {
            borderBottomColor: colors.border,
            borderBottomWidth: borders.width,
            gap: spacing.md,
            paddingBottom: space(spacing.lg),
            paddingHorizontal: edge,
            paddingTop: edge,
        },
        headerRow: {
            alignItems: "flex-start",
            flexDirection: "row",
            gap: spacing.sm,
        },
        headerText: { flex: 1, gap: spacing.xs, minWidth: 0 },
        titleRow: {
            alignItems: "center",
            columnGap: spacing.md,
            flexDirection: "row",
            flexWrap: "wrap",
            rowGap: spacing.xs,
        },
        title: { flexShrink: 1 },
        subtitle: textSize(typography.control),
        actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
        intro: {
            gap: space(spacing.lg),
            paddingHorizontal: edge,
            paddingVertical: space(spacing.lg),
        },
        fact: { gap: spacing.xxs },
        factValue: { fontWeight: "500", ...textSize(typography.control) },
        tabs: {
            // It stays in view while the section scrolls under it.
            backgroundColor: colors.surfaceRaised,
            paddingHorizontal: edge,
        },
        body: { padding: edge, paddingTop: space(spacing.lg) },
        hidden: { display: "none" },
    };
});
