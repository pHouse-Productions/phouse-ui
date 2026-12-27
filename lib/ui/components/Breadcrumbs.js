"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { Fragment } from "react";
import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webProps } from "../platform/web.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { opensElsewhere } from "./sideMenuModel.js";
import { Text } from "./Text.js";
/** Where a screen sits, from the top. */
export const Breadcrumbs = ({ items, slot, }) => {
    const styles = useStyles();
    const { colors } = useTheme();
    const { touch } = useResponsive();
    return (_jsx(View, { role: "navigation", "aria-label": "Breadcrumb", style: slot("breadcrumbs", [styles.root, touch && styles.rootTouch]), testID: "header-breadcrumbs", children: items.map((item, index) => (_jsxs(Fragment, { children: [index > 0 && (_jsx(View, { "aria-hidden": true, style: styles.separator, children: _jsx(ChevronRight, { size: 12, color: colors.textSubtle, strokeWidth: 2 }) })), _jsx(Crumb, { item: item, isLast: index === items.length - 1, slot: slot })] }, `${index}-${item.label}`))) }));
};
const Crumb = ({ item: { label, onPress, href }, isLast, slot, }) => {
    const styles = useStyles();
    const { touch } = useResponsive();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, 0);
    const isLink = isWeb && Boolean(href);
    const canPress = isLink || onPress !== undefined;
    const text = (_jsx(Text, { variant: "caption", tone: !canPress || hovered ? "default" : "muted", numberOfLines: 1, style: slot(["breadcrumb", !canPress && isLast && "breadcrumbCurrent"]), children: label }));
    if (!canPress)
        return (_jsx(View, { ...webProps({ "aria-current": isLast ? "page" : undefined }), style: styles.crumb, children: text }));
    const press = (event) => {
        if (isLink) {
            if (!onPress || opensElsewhere(event))
                return;
            event.preventDefault();
        }
        onPress?.();
    };
    return (_jsx(Pressable, { ...interactionProps, ...(isLink ? { href } : {}), role: isLink ? "link" : "button", "aria-label": label, onPress: press, style: [styles.crumb, touch && styles.crumbTouch, focusRing], children: text }));
};
const useStyles = createThemedStyles(({ radii, spacing }) => ({
    root: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.xs,
        minWidth: 0,
    },
    // Press areas reach into the space around the line, so the line stays slim.
    rootTouch: { marginVertical: -12 },
    separator: { flexShrink: 0 },
    crumb: {
        borderRadius: radii.sm,
        flexShrink: 1,
        justifyContent: "center",
        minHeight: 24,
        minWidth: 0,
    },
    crumbTouch: { minHeight: 44, minWidth: 24 },
}));
