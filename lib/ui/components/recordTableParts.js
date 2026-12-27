"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import X from "lucide-react-native/icons/x";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { edgeGap, PinToBottom } from "../platform/ScreenEdge.js";
import { useInsets } from "../platform/useInsets.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webProps, webStyle } from "../platform/web.js";
import { getShadowStyle } from "../theme/shadowStyle.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { orderActions } from "./actionModel.js";
import { Button } from "./Button.js";
import { CheckMark } from "./CheckMark.js";
import { IconButton } from "./IconButton.js";
import { Presence } from "./Presence.js";
import { resolveNoun } from "./recordNoun.js";
import { Text } from "./Text.js";
const bulkVariants = {
    default: "outline",
    accent: "primary",
    danger: "danger",
};
/** A checkbox without words, for a table row. It looks like `Checkbox`. */
export const SelectBox = ({ checked, label, slot, inCard = false, onToggle, testID, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const { touch } = useResponsive();
    const checkboxSlot = useSlots("Checkbox", undefined);
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const filled = checked !== false;
    return (_jsx(Pressable, { ...interactionProps, ...webProps({
            onKeyDown: (event) => {
                if (event.key !== " ")
                    return;
                event.preventDefault();
                onToggle();
            },
        }), role: "checkbox", "aria-label": label, "aria-checked": checked, onPress: onToggle, testID: testID, style: [
            styles.selectPress,
            inCard && styles.selectPressCard,
            touch && styles.selectPressTouch,
            focusRing,
        ], children: _jsx(View, { style: slot(["selectBox", filled && "selectBoxChecked"], checkboxSlot(["box", filled && "boxChecked"], [
                styles.selectBox,
                hovered && { borderColor: colors.accent },
                filled && styles.selectBoxFilled,
            ])), children: _jsx(CheckMark, { checked: checked, color: colors.onAccent, style: checkboxSlot("icon") }) }) }));
};
/**
 * The bar for ticked rows. A browser keeps it in view with `sticky`. Phones have
 * no such thing, so there it floats over the bottom edge of the screen.
 */
export const BulkBar = ({ visible, ...props }) => {
    const styles = useStyles();
    const { motion } = useTheme();
    const { bottom } = useInsets();
    // What the floating bar covers, so the last record can scroll clear of it.
    const [height, setHeight] = useState(64);
    const from = { opacity: 0, translateY: motion.distance.slide * 2 };
    const bar = (_jsx(Presence, { visible: visible, from: from, style: isWeb && [
            styles.bulkSticky,
            webStyle({ position: "sticky", bottom: bottom + edgeGap }),
        ], onLayout: ({ nativeEvent }) => setHeight(nativeEvent.layout.height), children: _jsx(BulkActions, { ...props }) }));
    if (isWeb)
        return bar;
    return (_jsxs(_Fragment, { children: [_jsx(PinToBottom, { children: bar }), visible && _jsx(View, { style: { height: height + edgeGap } })] }));
};
/** How many rows are ticked, and what to do with them. */
const BulkActions = ({ selection, actions, noun, slot, }) => {
    const styles = useStyles();
    const { selectedIds, hiddenCount, clear } = selection;
    const hidden = hiddenCount > 0 ? `, ${hiddenCount} not shown` : "";
    return (_jsxs(View, { role: "toolbar", "aria-label": `Actions for the selected ${resolveNoun(noun).plural}`, style: slot("bulkBar", styles.bulkBar), testID: "bulk-bar", children: [_jsxs(View, { style: styles.bulkSummary, children: [_jsx(IconButton, { icon: X, size: "sm", "aria-label": "Clear selection", onPress: clear, testID: "bulk-clear" }), _jsx(Text, { variant: "label", tabular: true, role: "status", style: slot("bulkCount", styles.bulkCount), testID: "bulk-count", children: `${selectedIds.length} selected${hidden}` })] }), _jsx(View, { style: slot("bulkActions", styles.bulkActions), children: orderActions(actions.map((action) => ({
                    ...action,
                    destructive: action.destructive || action.tone === "danger",
                    onPress: () => action.onPress([...selectedIds]),
                }))).map(({ id, label, icon, destructive, tone, ...action }) => (_jsx(Button, { size: "sm", variant: bulkVariants[tone ?? (destructive ? "danger" : "default")], leftIcon: icon, onPress: action.onPress, disabled: action.disabled, loading: action.loading, testID: action.testID ?? `bulk-${id}`, children: label }, id))) })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, shadows, spacing }) => ({
    selectPress: {
        alignItems: "center",
        alignSelf: "stretch",
        justifyContent: "center",
        minHeight: 28,
        width: 28,
    },
    selectPressCard: { marginLeft: -5, marginRight: 5 },
    // The box stays on the card's left padding, inside a full-size press area.
    selectPressTouch: {
        marginLeft: -spacing.md,
        marginRight: 0,
        minHeight: 44,
        width: 44,
    },
    bulkSticky: { zIndex: 2 },
    selectBox: {
        alignItems: "center",
        backgroundColor: colors.surface,
        borderColor: colors.controlBorder,
        borderRadius: radii.sm,
        borderWidth: Math.max(1.5, borders.width),
        height: 18,
        justifyContent: "center",
        width: 18,
    },
    selectBoxFilled: {
        backgroundColor: colors.accent,
        borderColor: colors.accent,
    },
    bulkBar: {
        alignItems: "center",
        backgroundColor: colors.surfaceRaised,
        borderColor: colors.borderStrong,
        borderRadius: radii.lg,
        borderWidth: borders.width,
        columnGap: spacing.lg,
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        paddingHorizontal: spacing.sm,
        paddingVertical: getDensityScale(density).space(spacing.sm),
        rowGap: spacing.sm,
        ...getShadowStyle(shadows.md),
    },
    bulkSummary: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.xs,
    },
    bulkCount: { fontWeight: "600" },
    // Three wide buttons need a second line on a phone.
    bulkActions: {
        flexDirection: "row",
        flexShrink: 1,
        flexWrap: "wrap",
        gap: spacing.sm,
        maxWidth: "100%",
    },
}));
