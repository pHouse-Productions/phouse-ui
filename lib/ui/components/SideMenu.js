"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import Search from "lucide-react-native/icons/search";
import { createContext, useContext, useId } from "react";
import { Animated, Pressable, ScrollView, View, } from "react-native";
import { useOpenSections } from "../hooks/useOpenSections.js";
import { useControllableState } from "../platform/useControllableState.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { usePresence } from "../platform/usePresence.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, toElement, webProps } from "../platform/web.js";
import { splitIconStyle, useSlots, } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { ThemeRegion } from "../theme/ThemeRegion.js";
import { getDensityScale } from "../tokens/density.js";
import { Badge } from "./Badge.js";
import { Chevron } from "./Chevron.js";
import { Collapsible } from "./Collapsible.js";
import { HeightTransition } from "./HeightTransition.js";
import { Input } from "./Input.js";
import { getSectionBadge, getSectionKey, getSideMenuItemLabel, opensElsewhere, searchSections, selectSideMenuItem, } from "./sideMenuModel.js";
import { SlotIcon } from "./SlotIcon.js";
import { Text } from "./Text.js";
const SideMenuContext = createContext({
    collapsed: false,
});
/** The menu's labels leave and return in step with the width of the sidebar. */
export const useRailTransition = (collapsed) => {
    const { mounted, progress } = usePresence(!collapsed, {
        appear: false,
        enter: "normal",
        exit: "normal",
        easing: "standard",
        // The width needs it, and both have to keep the same time.
        native: false,
    });
    return { isRail: collapsed && !mounted, labels: progress };
};
/** Lets brand and footer content switch to an icon-only form in the rail. */
export const useSideMenu = () => {
    const { collapsed } = useContext(SideMenuContext);
    return { collapsed };
};
/** The menu itself, filling its parent. `AppShell` places it for you. */
export const SideMenu = (props) => (_jsx(ThemeRegion, { name: "menu", children: _jsx(Menu, { ...props }) }));
const Menu = ({ sections, activeId, onSelectItem, brand, topSlot, searchable = false, searchPlaceholder = "Search menu", searchValue, onSearchChange, openSections, onOpenSectionsChange, footerItems = [], footer, collapsed = false, headerAction, roomy = false, "aria-label": ariaLabel = "Main navigation", styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("SideMenu", slotStyles);
    const { theme, density } = useTheme();
    const { row } = getDensityScale(density);
    const { touch } = useResponsive();
    const { isRail, labels } = useRailTransition(collapsed);
    const openState = useOpenSections({
        sections,
        activeId,
        openSections,
        onOpenSectionsChange,
    });
    const [search, setSearch] = useControllableState(searchValue, "", onSearchChange);
    // Nobody can see or clear the search in the rail.
    const query = searchable && !collapsed ? search.trim() : "";
    const isSearching = query !== "";
    const shownSections = searchSections(sections, query);
    const rowHeight = roomy || touch ? row.touch : row.pointer;
    const drawItem = (item) => (_jsx(MenuItem, { item: item, active: item.id === activeId, collapsed: isRail, labels: labels, height: rowHeight, slot: slot, onSelect: () => selectSideMenuItem(item, onSelectItem) }, item.id));
    return (_jsx(SideMenuContext.Provider, { value: { collapsed: isRail, labels }, children: _jsxs(View, { style: slot("root", [styles.menu, theme.regions?.menu && styles.menuFilled], style), children: [(brand || headerAction) && (_jsx(HeightTransition, { step: isRail, children: _jsxs(View, { style: slot("header", [
                            styles.header,
                            isRail && styles.headerCollapsed,
                        ]), children: [brand && (_jsx(View, { style: isRail ? undefined : styles.brand, children: brand })), headerAction] }) })), topSlot && (_jsx(Collapsible, { open: !collapsed, children: _jsx(View, { style: slot("top", styles.top), children: topSlot }) })), searchable && (_jsx(Collapsible, { open: !collapsed, children: _jsx(View, { style: slot("search", styles.top), children: _jsx(Input, { size: "toolbar", "aria-label": searchPlaceholder, placeholder: searchPlaceholder, value: search, onChangeText: setSearch, leftIcon: Search, clearable: true, autoCorrect: false, autoCapitalize: "none", testID: "side-menu-search" }) }) })), _jsxs(ScrollView, { role: "navigation", "aria-label": ariaLabel, style: styles.scroll, contentContainerStyle: styles.sections, children: [shownSections.map((section, index) => (_jsx(MenuSection, { section: section, isFirst: index === 0, isOpen: isSearching || openState.isOpen(section), canToggle: !isSearching, onToggle: () => openState.toggle(section), collapsed: collapsed, rowHeight: rowHeight, slot: slot, children: section.items.map(drawItem) }, getSectionKey(section) ?? index))), isSearching && shownSections.length === 0 && (_jsx(Text, { variant: "label", tone: "muted", role: "status", style: styles.noMatches, testID: "side-menu-no-matches", children: "Nothing in the menu matches." }))] }), footerItems.length > 0 && (_jsx(View, { role: "navigation", "aria-label": `${ariaLabel}, more`, style: slot("footerItems", styles.footerItems), testID: "side-menu-footer-items", children: footerItems.map(drawItem) })), footer && (_jsx(View, { style: slot("footer", [
                        styles.footer,
                        isRail && styles.footerCollapsed,
                    ]), children: footer }))] }) }));
};
const MenuSection = ({ section, isFirst, isOpen: isOpenNow, canToggle, onToggle, collapsed, rowHeight, slot, children, }) => {
    const styles = useStyles();
    const { spacing } = useTheme();
    const contentId = useId();
    const { title, collapsible = false } = section;
    const badge = getSectionBadge(section);
    const canClose = collapsible && canToggle && title !== undefined;
    const isOpen = !canClose || isOpenNow;
    return (_jsxs(View, { role: "group", "aria-label": title, style: slot("section", styles.section), children: [!isFirst && (_jsx(Collapsible, { open: collapsed, gap: spacing.xxs, unmountOnCollapse: true, children: _jsx(View, { style: styles.sectionDivider }) })), title && (_jsx(Collapsible, { open: !collapsed, gap: spacing.xxs, unmountOnCollapse: true, children: canClose ? (_jsx(SectionButton, { title: title, badge: badge, isOpen: isOpen, contentId: contentId, height: rowHeight, slot: slot, onPress: onToggle })) : badge === undefined && !collapsible ? (_jsx(Text, { variant: "caption", tone: "subtle", numberOfLines: 1, style: slot("sectionTitle", styles.sectionTitle), children: title })) : (_jsx(View, { style: [
                        styles.sectionButton,
                        collapsible && { minHeight: rowHeight },
                    ], children: _jsx(SectionTitle, { title: title, badge: badge, slot: slot }) })) })), _jsx(Collapsible, { id: contentId, open: isOpen || collapsed, gap: spacing.xxs, styles: { content: styles.section }, children: children })] }));
};
const SectionTitle = ({ title, badge, slot, }) => {
    const styles = useStyles();
    return (_jsxs(_Fragment, { children: [_jsx(View, { style: styles.itemLabel, children: _jsx(Text, { variant: "caption", tone: "subtle", numberOfLines: 1, style: slot("sectionTitle", [
                        styles.sectionTitle,
                        styles.sectionButtonTitle,
                    ]), children: title }) }), badge !== undefined && (_jsx(Badge, { size: "sm", dot: false, children: badge }))] }));
};
const SectionButton = ({ title, badge, isOpen, contentId, height, slot, onPress, }) => {
    const styles = useStyles();
    const { colors } = useTheme();
    const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    return (_jsxs(Pressable, { ...interactionProps, role: "button", "aria-label": badge === undefined ? title : `${title}, ${badge}`, "aria-expanded": isOpen, ...webProps({ "aria-controls": contentId }), onPress: onPress, testID: `side-menu-section-${title}`, style: [
            styles.sectionButton,
            { minHeight: height },
            hovered && styles.itemHovered,
            pressed && styles.itemPressed,
            focusRing,
        ], children: [_jsx(SectionTitle, { title: title, badge: badge, slot: slot }), _jsx(Chevron, { open: isOpen, size: 16, color: colors.textSubtle, style: slot("sectionChevron") })] }));
};
const MenuItem = ({ item, active, collapsed, labels, height, slot, onSelect, }) => {
    const styles = useStyles();
    const { colors } = useTheme();
    const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const { label, icon: Icon, badge, disabled = false, href } = item;
    const isLink = isWeb && href !== undefined && !disabled;
    const tone = disabled
        ? colors.textSubtle
        : active
            ? colors.accentText
            : hovered
                ? colors.text
                : colors.textMuted;
    const labelStyle = slot(["itemLabel", active && "itemLabelActive"], {
        color: tone,
    });
    const { color: ink } = splitIconStyle(labelStyle, tone);
    const itemStyle = slot(["item", hovered && !disabled && "itemHovered", active && "itemActive"], [
        styles.item,
        { height },
        collapsed && styles.itemCollapsed,
        !disabled && hovered && styles.itemHovered,
        !disabled && pressed && styles.itemPressed,
        active && styles.itemActive,
        disabled && styles.itemDisabled,
        focusRing,
    ]);
    const press = (event) => {
        if (isLink) {
            if (opensElsewhere(event))
                return;
            event.preventDefault();
        }
        onSelect();
    };
    return (_jsxs(Pressable, { ...interactionProps, ...webProps({ "aria-current": active ? "page" : undefined }), ...(isLink ? { href } : {}), 
        // The rail hides labels, so the browser shows them on hover.
        ref: (node) => {
            const element = toElement(node);
            if (element)
                element.title = collapsed ? label : "";
        }, role: isLink ? "link" : "button", "aria-label": getSideMenuItemLabel(item), accessibilityState: { selected: active, disabled }, disabled: disabled, onPress: press, testID: `side-menu-item-${item.id}`, style: itemStyle, children: [Icon ? (_jsx(SlotIcon, { icon: Icon, size: 18, color: tone, strokeWidth: 1.75, 
                // It follows a custom label color.
                style: slot(["itemIcon", active && "itemIconActive"], { color: ink }) })) : (collapsed && (_jsx(Text, { variant: "label", style: labelStyle, children: label.charAt(0).toUpperCase() }))), !collapsed && (_jsx(Animated.View, { style: [styles.itemLabel, { opacity: labels }], children: _jsx(Text, { variant: "label", numberOfLines: 1, style: labelStyle, children: label }) })), badge !== undefined &&
                (collapsed ? (_jsx(View, { style: styles.badgeDot })) : (_jsx(Animated.View, { style: { opacity: labels }, children: _jsx(Badge, { size: "sm", tone: active ? "accent" : "neutral", children: String(badge) }) })))] }));
};
export const SideMenuBrand = ({ mark, name, subtitle, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("SideMenuBrand", slotStyles);
    const { collapsed, labels } = useContext(SideMenuContext);
    return (_jsxs(View, { style: slot("root", styles.brandRow, style), children: [mark, !collapsed && (_jsxs(Animated.View, { style: [styles.brandText, labels && { opacity: labels }], children: [_jsx(Text, { variant: "section", numberOfLines: 1, style: slot("name", styles.brandName), children: name }), subtitle && (_jsx(Text, { variant: "caption", tone: "subtle", numberOfLines: 1, style: slot("subtitle"), children: subtitle }))] }))] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
    const { bar, space } = getDensityScale(density);
    return {
        menu: { flex: 1 },
        menuFilled: { backgroundColor: colors.surface },
        header: {
            alignItems: "center",
            flexDirection: "row",
            gap: spacing.sm,
            minHeight: bar,
            paddingLeft: spacing.xl,
            paddingRight: spacing.sm,
            paddingVertical: spacing.sm,
        },
        headerCollapsed: {
            flexDirection: "column",
            paddingLeft: 0,
            paddingRight: 0,
            paddingTop: spacing.lg,
        },
        brand: { flex: 1, minWidth: 0 },
        brandRow: { alignItems: "center", flexDirection: "row", gap: 10 },
        brandText: { flex: 1, minWidth: 0 },
        brandName: {
            letterSpacing: -0.3,
            // Larger type needs more room, or its tall letters lose their tops.
            lineHeight: Math.max(20, Math.round(typography.section.fontSize * 1.25)),
        },
        top: { paddingBottom: spacing.sm, paddingHorizontal: spacing.md },
        scroll: { flex: 1 },
        sections: {
            gap: space(spacing.lg),
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
        },
        section: { gap: spacing.xxs },
        sectionDivider: {
            borderTopColor: colors.border,
            borderTopWidth: borders.width,
            height: space(spacing.lg),
        },
        sectionButton: {
            alignItems: "center",
            borderRadius: radii.md,
            flexDirection: "row",
            gap: spacing.sm,
            paddingRight: spacing.md,
        },
        sectionButtonTitle: { paddingBottom: 0 },
        sectionTitle: {
            fontSize: 11,
            fontWeight: "600",
            letterSpacing: 0.6,
            paddingBottom: spacing.xs,
            paddingHorizontal: spacing.md,
            textTransform: "uppercase",
        },
        item: {
            alignItems: "center",
            borderRadius: radii.md,
            flexDirection: "row",
            gap: 10,
            paddingHorizontal: spacing.md,
        },
        itemCollapsed: { justifyContent: "center", paddingHorizontal: 0 },
        itemHovered: { backgroundColor: colors.surfaceHover },
        itemPressed: { backgroundColor: colors.surfacePressed },
        itemActive: { backgroundColor: colors.accentSoft },
        itemDisabled: { opacity: 0.6 },
        itemLabel: { flex: 1, minWidth: 0 },
        badgeDot: {
            backgroundColor: colors.accent,
            borderRadius: radii.full,
            height: 6,
            position: "absolute",
            right: 6,
            top: 6,
            width: 6,
        },
        noMatches: { fontWeight: "400", paddingHorizontal: spacing.md },
        footerItems: {
            borderTopColor: colors.border,
            borderTopWidth: borders.width,
            gap: spacing.xxs,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
        },
        footer: {
            borderTopColor: colors.border,
            borderTopWidth: borders.width,
            paddingHorizontal: spacing.xl,
            paddingVertical: space(spacing.md),
        },
        footerCollapsed: {
            alignItems: "center",
            overflow: "hidden",
            paddingHorizontal: 0,
        },
    };
});
