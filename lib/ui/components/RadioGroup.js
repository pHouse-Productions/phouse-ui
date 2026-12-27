"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef } from "react";
import { Animated, Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useCssTransition, useToggleValue } from "../platform/useMotion.js";
import { useResponsive } from "../platform/useResponsive.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getControlHeight, textSize } from "../tokens/scales.js";
import { Field } from "./Field.js";
import { Text } from "./Text.js";
/** Single-choice list with roving keyboard navigation. */
export const RadioGroup = ({ options, value = null, onValueChange, onChange, orientation = "vertical", disabled = false, label, helperText, error, required, "aria-label": ariaLabel, testID, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("RadioGroup", slotStyles);
    const refs = useRef(new Map());
    const enabled = options.filter((o) => !disabled && !o.disabled);
    const tabStop = enabled.some((o) => o.value === value)
        ? value
        : enabled[0]?.value;
    const select = (next) => {
        onValueChange?.(next);
        onChange?.(next);
    };
    const move = (current, key) => {
        const i = enabled.findIndex((o) => o.value === current);
        const last = enabled.length - 1;
        const map = {
            ArrowDown: i === last ? 0 : i + 1,
            ArrowRight: i === last ? 0 : i + 1,
            ArrowUp: i === 0 ? last : i - 1,
            ArrowLeft: i === 0 ? last : i - 1,
            Home: 0,
            End: last,
        };
        const next = i === -1 ? undefined : enabled[map[key] ?? -1];
        if (!next)
            return false;
        select(next.value);
        refs.current.get(next.value)?.focus();
        return true;
    };
    return (_jsx(Field, { label: label, helperText: helperText, error: error, required: required, slots: {
            root: slot("root", undefined, style),
            label: slot("label"),
            message: slot("message"),
        }, children: _jsx(View, { role: "radiogroup", "aria-label": ariaLabel ?? label, "aria-invalid": Boolean(error) || undefined, "aria-disabled": disabled || undefined, testID: testID, style: slot("group", orientation === "horizontal" ? styles.row : styles.col), children: options.map((opt) => (_jsx(RadioItem, { option: opt, selected: opt.value === value, disabled: disabled || Boolean(opt.disabled), isTabStop: opt.value === tabStop, slot: slot, onSelect: () => {
                    if (!disabled && !opt.disabled)
                        select(opt.value);
                }, onMove: (key) => move(opt.value, key), attach: (n) => {
                    if (n)
                        refs.current.set(opt.value, n);
                    else
                        refs.current.delete(opt.value);
                } }, opt.value))) }) }));
};
const RadioItem = (p) => {
    const { option, selected, disabled, isTabStop, slot, onSelect, onMove, attach, } = p;
    const { colors, density, typeScale } = useTheme();
    const styles = useStyles();
    const { touch } = useResponsive();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const dot = useToggleValue(selected, { duration: "fast", easing: "enter" });
    const pad = Math.max(0, (getControlHeight("sm", touch, density) - typeScale.body.lineHeight) / 2);
    return (_jsxs(Pressable, { ...interactionProps, ...webProps({
            onKeyDown: (e) => {
                if (disabled)
                    return;
                if (e.key === " ") {
                    e.preventDefault();
                    onSelect();
                }
                else if (onMove(e.key))
                    e.preventDefault();
            },
        }), ref: attach, role: "radio", "aria-label": option.label, "aria-checked": selected, "aria-disabled": disabled || undefined, accessibilityHint: option.description, disabled: disabled, tabIndex: isTabStop ? 0 : -1, onPress: onSelect, testID: option.testID, style: slot(["option", selected && "optionSelected", disabled && "optionDisabled"], [styles.option, { paddingVertical: pad }, useFocusRing(focusVisible)]), children: [_jsx(View, { style: slot(["indicator", selected && "indicatorSelected"], [
                    styles.indicator,
                    useCssTransition("border-color, background-color"),
                    hovered && !disabled && { borderColor: colors.accent },
                    selected && styles.selected,
                    disabled && styles.disabled,
                ]), children: _jsx(Animated.View, { style: [
                        slot("dot", [styles.dot, disabled && styles.dotOff]),
                        { opacity: dot, transform: [{ scale: dot }] },
                    ] }) }), _jsxs(View, { style: styles.text, children: [_jsx(Text, { tone: disabled ? "subtle" : "default", style: slot("optionLabel", styles.optLabel), children: option.label }), option.description && (_jsx(Text, { variant: "label", tone: "subtle", style: slot("optionDescription", styles.optDesc), children: option.description }))] })] }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing, typography }) => ({
    col: { alignItems: "stretch", gap: spacing.xs },
    row: {
        alignItems: "flex-start",
        columnGap: spacing.lg,
        flexDirection: "row",
        flexWrap: "wrap",
        rowGap: spacing.xs,
    },
    option: {
        alignItems: "flex-start",
        borderRadius: radii.md,
        flexDirection: "row",
        gap: spacing.md,
    },
    indicator: {
        alignItems: "center",
        backgroundColor: colors.surface,
        borderColor: colors.controlBorder,
        borderRadius: radii.full,
        borderWidth: Math.max(1.5, borders.width),
        height: 20,
        justifyContent: "center",
        marginTop: (typography.body.lineHeight - 20) / 2,
        width: 20,
    },
    selected: { borderColor: colors.accent },
    disabled: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.borderStrong,
    },
    dot: {
        backgroundColor: colors.accent,
        borderRadius: radii.full,
        height: 10,
        width: 10,
    },
    dotOff: { backgroundColor: colors.textSubtle },
    text: { flexShrink: 1, gap: spacing.xxs },
    optLabel: textSize(typography.control),
    optDesc: { fontWeight: "400" },
}));
