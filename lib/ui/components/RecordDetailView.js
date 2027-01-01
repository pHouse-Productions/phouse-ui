"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import FileSearch from "lucide-react-native/icons/file-search";
import X from "lucide-react-native/icons/x";
import { useState } from "react";
import { Animated, ScrollView, View, } from "react-native";
import { keyboardScrollProps } from "../keyboard/keyboard.js";
import { KeyboardSafeView } from "../keyboard/KeyboardSafeView.js";
import { KeyboardStickyFooter } from "../keyboard/KeyboardStickyFooter.js";
import { useControllableState } from "../platform/useControllableState.js";
import { useToggleValue } from "../platform/useMotion.js";
import { getBrowserWindow } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { breakpoints, textSize } from "../tokens/scales.js";
import { ActionMenu } from "./ActionMenu.js";
import { orderActions, splitActions } from "./actionModel.js";
import { Badge } from "./Badge.js";
import { Banner } from "./Banner.js";
import { Breadcrumbs } from "./Breadcrumbs.js";
import { Button } from "./Button.js";
import { useContentExpand } from "./drawerExpand.js";
import { EmptyState } from "./EmptyState.js";
import { isMarkdownField } from "./fieldFormat.js";
import { AiActionButton, HeaderSubtitle, HeaderTitle, } from "./headerParts.js";
import { IconButton } from "./IconButton.js";
import { MarkdownView } from "./MarkdownView.js";
import { ActionRow } from "./overlayParts.js";
import { ResponsiveGrid, useOwnWidth, } from "./ResponsiveGrid.js";
import { Skeleton } from "./Skeleton.js";
import { Tabs } from "./Tabs.js";
import { Text } from "./Text.js";
/**
 * One record: what it is, its key facts and its sections. Use it as a page, or
 * in a `Drawer` with `hideHeader`, `scrollable={false}` and `size="full"`. There it
 * also has a button that widens the drawer to the whole window.
 */
export const RecordDetailView = ({ title = "", subtitle, subtitleHref, onSubtitlePress, breadcrumbs = [], status, badge, badges = [], aiAction, primaryAction, secondaryActions = [], overflowActions = [], headerExtra, leading, onBack, onClose, metadata = [], schema, metadataColumns = { sm: 2, md: 3, lg: 4 }, tabs = [], tab: controlledTab, defaultTab, onTabChange, unmountInactiveTabs = false, loading = false, missing = false, missingMessage, error, onRetry, scrollRef, scrollEnabled = true, children, footer, expandable, expanded, defaultExpanded, onExpandedChange, onExpand, expandHref, expandLabel, collapseLabel, styles: slotStyles, style, }) => {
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
    const isBlocked = loading || missing;
    const allBadges = [
        ...(status ? [status] : []),
        ...(badge ? [badge] : []),
        ...badges,
    ];
    const roomy = width >= breakpoints.wide;
    const { inline, menu } = resolveDetailActions({
        primaryAction,
        secondaryActions,
        overflowActions,
        roomy,
    });
    const hasLeading = leading !== undefined &&
        leading !== null &&
        leading !== false &&
        leading !== "";
    const hasHeaderExtra = headerExtra !== undefined &&
        headerExtra !== null &&
        headerExtra !== false &&
        headerExtra !== "";
    const badgeStrip = !isBlocked && allBadges.length > 0 && (_jsx(View, { style: styles.badges, children: allBadges.map((b, i) => (_jsx(Badge, { tone: b.tone, dot: b.dot, variant: b.variant, icon: b.icon, children: b.label }, `${i}-${b.label}`))) }));
    const hasIntro = Boolean(error) || metadata.length > 0 || Boolean(children);
    return (_jsx(KeyboardSafeView, { scrollable: false, style: slot("root", styles.root, style), children: _jsxs(View, { style: styles.fill, onLayout: onLayout, testID: "record-detail", children: [_jsxs(View, { style: slot("header", [
                        styles.header,
                        !roomy && styles.headerCompact,
                    ]), testID: "detail-header", children: [breadcrumbs.length > 0 && (_jsx(Breadcrumbs, { items: breadcrumbs, slot: slot })), _jsxs(View, { style: [styles.headerRow, !roomy && styles.headerRowCompact], testID: "detail-header-row", children: [_jsxs(View, { style: [
                                        styles.headerMain,
                                        roomy ? styles.headerMainRoomy : styles.headerMainCompact,
                                    ], children: [_jsxs(View, { style: [
                                                styles.titleGroup,
                                                roomy ? styles.titleGroupRoomy : styles.titleGroupCompact,
                                            ], children: [leading, onBack && (_jsx(IconButton, { icon: ArrowLeft, size: "sm", "aria-label": "Back", onPress: () => onBack(), style: !hasLeading && styles.backButton, testID: "detail-back" })), _jsxs(View, { style: [styles.titleRow, !roomy && styles.titleRowCompact], children: [loading && !title ? (_jsx(Skeleton, { variant: "text", lines: 1, width: "55%" })) : (_jsx(HeaderTitle, { level: 2, lines: roomy ? undefined : 1, style: slot("title", [
                                                                styles.title,
                                                                !roomy && styles.titleCompact,
                                                            ]), testID: "detail-title", children: title })), roomy && badgeStrip] })] }), !isBlocked &&
                                            (aiAction || inline.length > 0 || menu.length > 0) && (_jsxs(View, { style: [
                                                styles.actionGroup,
                                                roomy
                                                    ? styles.actionGroupRoomy
                                                    : styles.actionGroupCompact,
                                            ], children: [(aiAction || inline.length > 0) && (_jsxs(View, { role: "group", "aria-label": "Actions", style: slot("actions", [
                                                        styles.actions,
                                                        !roomy && styles.actionsCompact,
                                                    ]), testID: "detail-actions", children: [aiAction && (_jsx(AiActionButton, { action: aiAction, compact: !roomy, size: "sm", defaultTestID: "detail-ai", style: slot("aiAction") })), inline.map(({ action, defaultVariant }, i) => (_jsx(DetailActionButton, { action: action, defaultVariant: defaultVariant, compact: !roomy }, `${i}-${action.label}`)))] })), menu.length > 0 && (_jsx(ActionMenu, { actions: menu, size: "sm", testID: "detail-more", styles: {
                                                        popover: slot("menu"),
                                                        item: slot("menuItem"),
                                                        itemLabel: slot("menuItemLabel"),
                                                    } }))] }))] }), (expandButton || onClose) && (_jsxs(View, { style: [
                                        styles.windowControls,
                                        !roomy && styles.windowControlsCompact,
                                    ], children: [expandButton, onClose && (_jsx(IconButton, { icon: X, size: "sm", "aria-label": "Close", onPress: () => onClose(), testID: "detail-close" }))] }))] }), !roomy && badgeStrip, subtitle && !loading && (_jsx(HeaderSubtitle, { href: subtitleHref, onPress: onSubtitlePress, slot: slot, base: styles.subtitle, testID: "detail-subtitle-link", children: subtitle })), !isBlocked && hasHeaderExtra && (_jsx(View, { style: styles.headerExtra, testID: "detail-header-extra", children: headerExtra }))] }), isBlocked ? (_jsx(DetailStateView, { loading: loading, missingMessage: missingMessage })) : (_jsxs(ScrollView, { ...keyboardScrollProps, ref: scrollRef, scrollEnabled: scrollEnabled, style: styles.fill, stickyHeaderIndices: tabs.length > 0 ? [hasIntro ? 1 : 0] : undefined, children: [hasIntro && (_jsxs(View, { style: styles.intro, children: [error && (_jsx(View, { testID: "detail-error", children: _jsx(Banner, { tone: "danger", title: error, action: onRetry && (_jsx(Button, { size: "sm", variant: "outline", onPress: () => onRetry(), testID: "detail-retry", children: "Try again" })) }) })), metadata.length > 0 && (_jsx(MetadataBlock, { items: metadata, schema: schema, columns: metadataColumns, slot: slot })), children] })), active && (_jsx(View, { style: slot("tabs", styles.tabs), children: _jsx(Tabs, { "aria-label": `${title} sections`, items: tabs, value: active.value, onValueChange: setTab }) })), active && (_jsx(View, { style: slot("body", styles.body), children: tabs
                                .filter(({ value }) => value === active.value ||
                                (!unmountInactiveTabs && visited.has(value)))
                                .map(({ value, label, content }) => (_jsx(TabPanel, { label: label, active: value === active.value, children: content }, value))) }))] })), !isBlocked && footer && (_jsx(KeyboardStickyFooter, { style: slot("footer"), children: _jsx(ActionRow, { children: footer }) }))] }) }));
};
const DetailStateView = ({ loading, missingMessage, }) => {
    const styles = useStyles();
    return loading ? (_jsxs(View, { style: styles.stateBody, testID: "detail-loading", children: [_jsx(Skeleton, { variant: "text", lines: 2, "aria-label": "Loading details" }), _jsx(Skeleton, { variant: "card", lines: 3 })] })) : (_jsx(View, { style: styles.stateBody, testID: "detail-missing", children: _jsx(EmptyState, { icon: FileSearch, title: "Record not found", description: missingMessage ?? "It may have been removed or moved." }) }));
};
const isMarkdownItem = (schema, item) => typeof item.value === "string" &&
    (item.format === "markdown" ||
        (item.name !== undefined && isMarkdownField(schema, item.name)));
/** Markdown needs the room, so it takes the full width unless told otherwise. */
const toMarkdownItem = (item) => {
    const { value, fullWidth = true } = item;
    return typeof value === "string" && value.trim() !== ""
        ? { ...item, fullWidth, value: _jsx(MarkdownView, { value: value }) }
        : { ...item, fullWidth, value: "—" };
};
const MetadataBlock = ({ items, schema, columns, slot, }) => {
    const styles = useStyles();
    const runs = [];
    items.forEach((given, i) => {
        const item = isMarkdownItem(schema, given) ? toMarkdownItem(given) : given;
        const prev = runs.at(-1);
        if (item.fullWidth)
            runs.push({ full: true, item, i });
        else if (prev && !prev.full)
            prev.items.push(item);
        else
            runs.push({ full: false, items: [item], i });
    });
    const fact = (item, key) => (_jsxs(View, { style: [styles.fact, item.fullWidth && styles.factFull], children: [_jsx(Text, { variant: "caption", tone: "subtle", style: slot("metadataLabel"), children: item.label }), typeof item.value === "string" || typeof item.value === "number" ? (_jsx(Text, { tabular: !item.fullWidth, style: slot("metadataValue", styles.factValue), children: item.value })) : (item.value)] }, key));
    return (_jsx(View, { style: slot("metadata", styles.metadata), children: runs.map((r) => r.full ? (fact(r.item, `${r.i}-${r.item.label}`)) : (_jsx(ResponsiveGrid, { columns: columns, measure: "container", children: r.items.map((item, j) => fact(item, `${r.i + j}-${item.label}`)) }, `g-${r.i}`))) }));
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
const toIndexedAction = (action, source, index) => ({
    id: `${source}-${index}-${action.label}`,
    label: action.label,
    "aria-label": action["aria-label"],
    description: action.description,
    icon: action.icon,
    priority: action.priority,
    destructive: Boolean(action.destructive || action.variant === "danger"),
    disabled: Boolean(action.disabled || action.loading),
    testID: action.testID,
    onPress: () => {
        if (action.onPress)
            action.onPress();
        else if (action.href)
            getBrowserWindow()?.location.assign(action.href);
    },
    detail: action,
});
// Clear priority after sorting so ActionMenu keeps the exact order passed in
// (demoted actions ahead of overflowActions, destructive items last).
const toMenuAction = ({ detail: _detail, priority: _priority, ...action }) => action;
const resolveDetailActions = ({ primaryAction, secondaryActions, overflowActions, roomy, }) => {
    const overflowWrapped = overflowActions.map((action, index) => toIndexedAction(action, "overflow", index));
    if (roomy) {
        return {
            inline: [
                ...secondaryActions.map((action) => ({
                    action,
                    defaultVariant: "outline",
                })),
                ...(primaryAction
                    ? [{ action: primaryAction, defaultVariant: "primary" }]
                    : []),
            ],
            menu: orderActions(overflowWrapped).map(toMenuAction),
        };
    }
    const secondaryWrapped = secondaryActions.map((action, index) => toIndexedAction(action, "secondary", index));
    if (primaryAction?.icon) {
        return {
            inline: [{ action: primaryAction, defaultVariant: "primary" }],
            menu: [
                ...orderActions(secondaryWrapped),
                ...orderActions(overflowWrapped),
            ].map(toMenuAction),
        };
    }
    // On narrow widths, keep only icon actions inline so text buttons never
    // starve the title; demote iconless actions ahead of overflowActions.
    const demotedPrimary = primaryAction
        ? [toIndexedAction(primaryAction, "primary", 0)]
        : [];
    const iconSecondary = secondaryWrapped.filter((item) => Boolean(item.icon));
    const { inline: promoted } = splitActions(iconSecondary, 1);
    const promotedSet = new Set(promoted);
    const demotedSecondary = orderActions(secondaryWrapped.filter((item) => !promotedSet.has(item)));
    return {
        inline: promoted.map((item) => ({
            action: item.detail,
            defaultVariant: "outline",
        })),
        menu: [
            ...demotedPrimary,
            ...demotedSecondary,
            ...orderActions(overflowWrapped),
        ].map(toMenuAction),
    };
};
const DetailActionButton = ({ action: { label, "aria-label": ariaLabel = label, description: _description, icon, variant, destructive, priority: _priority, ...action }, defaultVariant, compact, }) => {
    const resolvedVariant = variant ?? (destructive ? "danger" : defaultVariant);
    return compact && icon ? (_jsx(IconButton, { size: "sm", variant: resolvedVariant, icon: icon, "aria-label": ariaLabel, title: label, ...action })) : (_jsx(Button, { size: "sm", variant: resolvedVariant, leftIcon: icon, "aria-label": ariaLabel, ...action, children: label }));
};
const useStyles = createThemedStyles(({ borders, colors, density, spacing, typography }) => {
    const { space } = getDensityScale(density);
    const edge = space(spacing.xl);
    return {
        // The same shade as the drawer or sheet it usually sits in.
        root: { backgroundColor: colors.surfaceRaised },
        fill: { flex: 1, minHeight: 0 },
        header: {
            borderBottomColor: colors.border,
            borderBottomWidth: borders.width,
            gap: spacing.xs,
            paddingBottom: space(spacing.lg),
            paddingHorizontal: edge,
            paddingTop: edge,
        },
        headerCompact: {
            gap: spacing.sm,
            paddingBottom: space(spacing.md),
            paddingTop: space(spacing.md),
        },
        headerRow: {
            alignItems: "center",
            flexDirection: "row",
            gap: spacing.sm,
        },
        headerRowCompact: { gap: spacing.xs },
        headerMain: {
            alignItems: "center",
            flex: 1,
            flexDirection: "row",
            minWidth: 0,
        },
        headerMainRoomy: {
            columnGap: spacing.sm,
            flexWrap: "wrap",
            rowGap: spacing.sm,
        },
        headerMainCompact: { flexWrap: "nowrap", gap: spacing.xs },
        titleGroup: {
            alignItems: "center",
            flexDirection: "row",
            flexGrow: 1,
            flexShrink: 1,
            gap: spacing.sm,
        },
        titleGroupRoomy: { flexBasis: 220, minWidth: 220 },
        titleGroupCompact: { gap: spacing.xs, minWidth: 0 },
        backButton: { marginLeft: -spacing.sm },
        titleRow: {
            alignItems: "center",
            columnGap: spacing.md,
            flex: 1,
            flexDirection: "row",
            flexWrap: "wrap",
            rowGap: spacing.xs,
        },
        titleRowCompact: { flexWrap: "nowrap", minWidth: 0 },
        title: { flexShrink: 1 },
        titleCompact: {
            fontSize: Math.min(typography.title.fontSize, 20),
            lineHeight: Math.min(typography.title.lineHeight, 26),
        },
        badges: {
            alignItems: "center",
            flexDirection: "row",
            flexWrap: "wrap",
            gap: spacing.xs,
        },
        subtitle: textSize(typography.control),
        actionGroup: {
            alignItems: "center",
            flexDirection: "row",
            gap: spacing.sm,
            maxWidth: "100%",
        },
        actionGroupRoomy: { flexShrink: 1, flexWrap: "wrap" },
        actionGroupCompact: {
            flexShrink: 0,
            flexWrap: "nowrap",
            gap: spacing.xs,
        },
        actions: {
            alignItems: "center",
            flexDirection: "row",
            flexShrink: 1,
            flexWrap: "wrap",
            gap: spacing.sm,
            maxWidth: "100%",
        },
        actionsCompact: { flexShrink: 0, flexWrap: "nowrap", gap: spacing.xs },
        windowControls: {
            alignItems: "center",
            flexDirection: "row",
            flexShrink: 0,
            gap: spacing.sm,
        },
        windowControlsCompact: { gap: spacing.xs },
        headerExtra: {
            alignItems: "center",
            flexDirection: "row",
            flexWrap: "wrap",
            gap: spacing.sm,
            paddingTop: spacing.xs,
        },
        intro: {
            gap: space(spacing.lg),
            paddingHorizontal: edge,
            paddingVertical: space(spacing.lg),
        },
        metadata: { gap: space(spacing.lg) },
        fact: { gap: spacing.xxs },
        factFull: { alignSelf: "stretch" },
        factValue: { fontWeight: "500", ...textSize(typography.control) },
        stateBody: { flex: 1, gap: space(spacing.lg), padding: edge },
        tabs: {
            // It stays in view while the section scrolls under it.
            backgroundColor: colors.surfaceRaised,
            paddingHorizontal: edge,
        },
        body: { padding: edge, paddingTop: space(spacing.lg) },
        hidden: { display: "none" },
    };
});
