"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { useContext } from "react";
import { Platform, Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { textSize } from "../tokens/scales.js";
import { Collapsible } from "./Collapsible.js";
import { getLinkProps } from "./linkProps.js";
import { SettingsInsetContext } from "./SettingsGroup.js";
import { SlotIcon } from "./SlotIcon.js";
import { Text } from "./Text.js";
/** One setting: what it is, what it is set to, and how to change it. */
export const SettingsRow = ({ label, description, icon, value, accessory, onPress, href, destructive = false, error, disabled = false, children, testID, styles: slotStyles, style, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const slot = useSlots("SettingsRow", slotStyles);
    const { touch } = useResponsive();
    const inset = useContext(SettingsInsetContext) ?? 0;
    const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const { row } = getDensityScale(density);
    const quietInk = disabled ? colors.textSubtle : colors.textMuted;
    const link = getLinkProps({ href: disabled ? undefined : href, onPress });
    const isNavigable = Boolean(onPress || (Platform.OS === "web" && href));
    const content = (_jsxs(_Fragment, { children: [icon && (_jsx(SlotIcon, { icon: icon, size: 18, color: destructive && !disabled ? colors.dangerText : quietInk, style: slot("icon") })), _jsxs(View, { style: styles.words, children: [_jsx(Text, { tone: disabled ? "subtle" : destructive ? "danger" : "default", style: slot(["label", destructive && "labelDestructive"], styles.label), children: label }), description && (_jsx(Text, { variant: "label", tone: disabled ? "subtle" : "muted", style: slot("description", styles.description), children: description }))] }), value !== undefined && (_jsx(Text, { tone: disabled ? "subtle" : "muted", tabular: true, style: slot("value", styles.value), children: value })), isNavigable && accessory === undefined && !destructive && (_jsx(ChevronRight, { size: 16, color: colors.textSubtle, strokeWidth: 2 }))] }));
    const box = [
        styles.row,
        { minHeight: (touch ? row.touch : row.pointer) + 8, paddingLeft: inset },
        !accessory && { paddingRight: inset },
    ];
    return (_jsxs(View, { style: slot([
            "root",
            hovered && !disabled && "rowHovered",
            pressed && !disabled && "rowPressed",
        ], [
            link && hovered && !disabled && styles.hovered,
            link && pressed && !disabled && styles.pressed,
        ], style), children: [_jsxs(View, { style: styles.line, children: [link ? (_jsx(Pressable, { ...interactionProps, ...link, role: disabled && href && Platform.OS === "web" ? "link" : link.role, "aria-label": value === undefined ? label : `${label}, ${value}`, accessibilityHint: description, disabled: disabled, testID: testID, style: slot("row", [...box, focusRing]), children: content })) : (_jsx(View, { testID: testID, role: disabled && Boolean(href) ? "link" : undefined, "aria-label": disabled && href
                            ? value === undefined
                                ? label
                                : `${label}, ${value}`
                            : undefined, "aria-disabled": disabled && Boolean(href) ? true : undefined, accessibilityState: disabled && Boolean(href) ? { disabled: true } : undefined, style: slot("row", box), children: content })), accessory && (_jsx(View, { style: [styles.accessory, { paddingRight: inset }], children: accessory }))] }), children && (_jsx(View, { style: [styles.more, { paddingHorizontal: inset }], children: children })), _jsx(Collapsible, { open: Boolean(error), gap: 0, unmountOnCollapse: true, children: error && (_jsx(Text, { variant: "label", tone: "danger", role: "alert", style: slot("error", [styles.error, { paddingHorizontal: inset }]), children: error })) })] }));
};
const useStyles = createThemedStyles(({ colors, density, spacing, typography }) => {
    const { space } = getDensityScale(density);
    return {
        line: { alignItems: "center", flexDirection: "row" },
        row: {
            alignItems: "center",
            flex: 1,
            flexDirection: "row",
            gap: spacing.md,
            minWidth: 0,
            paddingVertical: space(spacing.md),
        },
        hovered: { backgroundColor: colors.surfaceHover },
        pressed: { backgroundColor: colors.surfacePressed },
        words: { flex: 1, gap: spacing.xxs, minWidth: 0 },
        label: textSize(typography.control),
        description: { fontWeight: "400" },
        value: {
            flexShrink: 1,
            textAlign: "right",
            ...textSize(typography.control),
        },
        accessory: { flexShrink: 0, paddingLeft: spacing.md },
        more: { paddingBottom: space(spacing.md) },
        error: { fontWeight: "400", paddingBottom: space(spacing.md) },
    };
});
