"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Animated, Pressable, ScrollView, StyleSheet, View, } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useCssTransition } from "../platform/useMotion.js";
import { useResponsive } from "../platform/useResponsive.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getControlHeight } from "../tokens/scales.js";
import { Text } from "./Text.js";
import { useRovingFocus } from "./useRovingFocus.js";
import { useSlidingIndicator } from "./useSlidingIndicator.js";
const borderColors = [
    "borderColor",
    "borderTopColor",
    "borderRightColor",
    "borderBottomColor",
    "borderLeftColor",
];
const paintKeys = [
    ...borderColors,
    "backgroundColor",
    "borderStyle",
    "borderWidth",
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
    "borderRadius",
    "borderTopLeftRadius",
    "borderTopRightRadius",
    "borderBottomLeftRadius",
    "borderBottomRightRadius",
    "boxShadow",
];
/**
 * A theme says how a selected tab looks. That look moves to the mark that slides,
 * and the tab keeps its own size with nothing painted on it.
 */
const splitSelected = (tab, selected) => {
    const plain = StyleSheet.flatten(tab) ?? {};
    const chosen = StyleSheet.flatten(selected) ?? {};
    const { borderColor: _border, borderTopColor: _top, borderRightColor: _right, borderBottomColor: _bottom, borderLeftColor: _left, backgroundColor: _background, boxShadow: _shadow, ...size } = chosen;
    const pick = (from, keys) => Object.fromEntries(keys
        .filter((key) => from[key] !== undefined)
        .map((key) => [key, from[key]]));
    return {
        paint: pick(chosen, paintKeys),
        rest: {
            ...size,
            borderColor: "transparent",
            ...pick(plain, [...borderColors, "backgroundColor", "boxShadow"]),
        },
    };
};
/** Underlined tabs for sibling sections of one record or page. */
export const Tabs = ({ items, value, onValueChange, "aria-label": ariaLabel, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("Tabs", slotStyles);
    const { density } = useTheme();
    const { touch } = useResponsive();
    const values = items.map((item) => item.value);
    const rovingProps = useRovingFocus(values, value, onValueChange);
    const { frame, top, height, onItemLayout } = useSlidingIndicator(values, value);
    const base = [styles.tab, { height: getControlHeight("md", touch, density) }];
    const plainStyle = slot("tab", base);
    const selectedStyle = slot(["tab", "tabSelected"], [...base, styles.tabSelected]);
    const { paint, rest } = splitSelected(plainStyle, selectedStyle);
    return (_jsx(View, { style: slot("root", styles.frame, style), children: _jsx(ScrollView, { horizontal: true, showsHorizontalScrollIndicator: false, children: _jsxs(View, { role: "tablist", "aria-label": ariaLabel, style: styles.list, children: [frame && (_jsx(Animated.View, { testID: "tabs-indicator", style: [
                            slot("indicator", [styles.indicator, paint]),
                            { ...frame, top, height },
                        ] })), items.map((item) => (_jsx(Tab, { ...rovingProps(item.value), item: item, slot: slot, selected: item.value === value, 
                        // Until the mark has a place, the tab wears its own look.
                        frameStyle: item.value !== value ? plainStyle : frame ? rest : selectedStyle, onPress: () => onValueChange(item.value), onLayout: (layout) => onItemLayout(item.value, layout) }, item.value)))] }) }) }));
};
const Tab = ({ item, slot, selected, frameStyle, onPress, onLayout, ...roving }) => {
    const { colors } = useTheme();
    const { label, count, badge } = item;
    const badgeValue = badge === "" ? undefined : badge;
    const extra = badgeValue ?? count;
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const transition = useCssTransition("color");
    const labelStyle = slot(["label", selected && "labelSelected"], [
        transition,
        { color: selected || hovered ? colors.text : colors.textMuted },
    ]);
    return (_jsxs(Pressable, { ...interactionProps, ...roving, role: "tab", "aria-label": badgeValue === undefined ? label : `${label}, ${badgeValue}`, "aria-selected": selected, onPress: onPress, onLayout: (event) => onLayout(event.nativeEvent.layout), style: [frameStyle, focusRing], children: [_jsx(Text, { variant: "label", style: labelStyle, children: label }), extra !== undefined && (_jsx(Text, { variant: "caption", tone: "subtle", tabular: true, style: slot("count"), children: extra }))] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => ({
    frame: {
        alignSelf: "stretch",
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
    },
    list: { flexDirection: "row", gap: spacing.xs },
    indicator: { position: "absolute" },
    tab: {
        alignItems: "center",
        borderBottomColor: "transparent",
        borderBottomWidth: borders.strongWidth,
        borderRadius: radii.sm,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
        flexDirection: "row",
        gap: 6,
        paddingHorizontal: getDensityScale(density).space(spacing.sm),
    },
    tabSelected: { borderBottomColor: colors.accent },
}));
