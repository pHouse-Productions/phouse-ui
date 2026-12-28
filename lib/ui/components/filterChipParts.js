"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import Check from "lucide-react-native/icons/check";
import ListFilter from "lucide-react-native/icons/list-filter";
import X from "lucide-react-native/icons/x";
import { useRef } from "react";
import { Pressable, View, } from "react-native";
import { isWeb, noOutline, webProps } from "../platform/web.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useCssTransition } from "../platform/useMotion.js";
import { useResponsive } from "../platform/useResponsive.js";
import { useWebTitle } from "../platform/useWebTitle.js";
import { splitIconStyle } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getChipHeight } from "../tokens/scales.js";
import { BottomSheet } from "./BottomSheet.js";
import { Button } from "./Button.js";
import { Chevron } from "./Chevron.js";
import { PopoverPanel } from "./PopoverPanel.js";
import { SlotIcon } from "./SlotIcon.js";
import { Text } from "./Text.js";
export const summarizeChoices = (options) => {
    const [first, ...others] = options;
    return first ? { text: first.label, more: others.length } : null;
};
/** The same for a screen reader, which has room for a few more names. */
export const describeChoices = (options) => {
    const names = options.slice(0, 3).map(({ label }) => label);
    const more = options.length - names.length;
    return [...names, ...(more > 0 ? [`${more} more`] : [])].join(", ") || "any";
};
/**
 * A toolbar chip that says what it filters by and opens a panel to change it.
 * The clear button sits beside the pressable words, because a button cannot hold
 * another one.
 */
export const FilterChip = ({ label, icon, summary, description, isOpen, triggerProps, atDefault = false, onClear, disabled = false, slot, style, testID, children, onClose, popoverSlot, panelSize, scrollable = true, hasDone = true, compact = false, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const { isWide, touch } = useResponsive();
    const anchor = useRef(null);
    const trigger = useRef(null);
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const transition = useCssTransition("background-color, border-color");
    const active = summary !== null && !atDefault;
    const { height, reach } = useChipSize();
    const iconOnly = compact && icon !== undefined;
    useWebTitle(trigger, iconOnly ? `${label}: ${description}` : undefined);
    const ink = disabled
        ? colors.textSubtle
        : active
            ? colors.accentText
            : colors.text;
    const quietInk = active && !disabled ? colors.accentText : colors.textSubtle;
    const words = { color: ink };
    const valueStyle = slot("value", [styles.value, words]);
    const clearable = onClear !== undefined && active && !disabled && !iconOnly;
    return (_jsxs(_Fragment, { children: [_jsxs(View, { ref: anchor, style: slot([
                    "root",
                    active && "rootActive",
                    isOpen && "rootOpen",
                    disabled && "rootDisabled",
                ], [
                    styles.chip,
                    transition,
                    { minHeight: height },
                    hovered && !disabled && styles.chipHovered,
                    active && styles.chipActive,
                    isOpen && styles.chipOpen,
                    disabled && styles.chipDisabled,
                    focusRing,
                ], style), children: [_jsxs(Pressable, { ...interactionProps, ...triggerProps, ref: trigger, role: "button", "aria-label": `${label} filter: ${description}`, disabled: disabled, testID: testID, style: [
                            styles.trigger,
                            clearable && styles.triggerBesideClear,
                            iconOnly && styles.triggerCompact,
                            reach,
                        ], children: [icon && (_jsx(SlotIcon, { icon: icon, size: iconOnly ? 16 : 14, color: iconOnly ? ink : quietInk, style: slot("icon", styles.icon) })), iconOnly ? (summary &&
                                !atDefault && (_jsx(Text, { variant: "label", tabular: true, style: valueStyle, children: summary.more + 1 }))) : (_jsxs(_Fragment, { children: [_jsxs(Text, { variant: "label", numberOfLines: 1, style: slot("label", [styles.label, words]), children: [summary ? `${label}: ` : label, summary && (_jsx(Text, { variant: "label", style: valueStyle, children: summary.text }))] }), summary !== null && summary.more > 0 && (_jsx(Text, { variant: "label", tabular: true, style: [valueStyle, styles.more], testID: testID && `${testID}-more`, children: `+${summary.more}` }))] })), !clearable && !iconOnly && (_jsx(Chevron, { open: isOpen, size: 14, color: quietInk, style: slot("chevron") }))] }), clearable && (_jsx(ClearButton, { label: `Clear ${label.toLowerCase()} filter`, width: touch ? 44 : 26, size: 14, styleOf: (base) => slot("clearButton", base), style: reach, onPress: () => {
                            onClear?.();
                            // This button goes away, so keep the keyboard's place.
                            trigger.current?.focus();
                        }, testID: testID && `${testID}-clear` }))] }), isWide ? (_jsx(PopoverPanel, { visible: isOpen, onClose: onClose, name: `${label} filter`, anchor: anchor, size: panelSize, 
                // A chip that grows can wrap onto the next line.
                measureKey: `${summary?.text} ${summary?.more} ${iconOnly}`, slot: popoverSlot, testID: "filter-popover", children: children })) : (_jsx(BottomSheet, { visible: isOpen, onClose: onClose, title: label, scrollable: scrollable, footer: hasDone && _jsx(Button, { onPress: onClose, children: "Done" }), children: children }))] }));
};
/** A slim chip, and how far a finger can press past its edges. */
const useChipSize = () => {
    const { density } = useTheme();
    const { touch } = useResponsive();
    const height = getChipHeight(touch, density);
    return {
        height,
        reach: touch
            ? {
                marginVertical: (height - getDensityScale(density).row.touch) / 2 - 1,
            }
            : undefined,
    };
};
/** A toolbar chip that is on or off. It opens nothing. */
export const ToggleChip = ({ label, icon, isOn, onToggle, compact = false, slot, testID, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const trigger = useRef(null);
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const transition = useCssTransition("background-color, border-color");
    const { height, reach } = useChipSize();
    useWebTitle(trigger, compact ? `${label}: ${isOn ? "on" : "off"}` : undefined);
    const ink = isOn ? colors.accentText : colors.text;
    // A tick says it is on without relying on the color.
    const ownIcon = compact ? (icon ?? ListFilter) : icon;
    const icons = [ownIcon, isOn && Check].filter((shown) => shown !== undefined);
    return (_jsx(View, { style: slot(["root", isOn && "rootActive"], [
            styles.chip,
            transition,
            { minHeight: height },
            hovered && styles.chipHovered,
            isOn && styles.chipActive,
            focusRing,
        ]), children: _jsxs(Pressable, { ...interactionProps, ...webProps({ "aria-pressed": isOn }), ref: trigger, role: "button", "aria-label": label, "aria-selected": isWeb ? undefined : isOn, onPress: onToggle, testID: testID, style: [styles.trigger, compact && styles.triggerCompact, reach], children: [icons.map((shown, index) => shown && (_jsx(SlotIcon, { icon: shown, size: compact ? 16 : 14, color: isOn || compact ? ink : colors.textSubtle, style: slot("icon", styles.icon) }, index))), !compact && (_jsx(Text, { variant: "label", numberOfLines: 1, style: slot("label", [
                        styles.label,
                        { color: ink },
                        isOn && styles.value,
                    ]), children: label }))] }) }));
};
/** An × as tall as the control it sits in. */
export const ClearButton = ({ label, width, size = 16, styleOf = (base) => base, style, onPress, testID, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const { frame, color } = splitIconStyle(styleOf([styles.clear, { width }, style, focusRing]), hovered ? colors.text : colors.textMuted);
    return (_jsx(Pressable, { ...interactionProps, role: "button", "aria-label": label, onPress: onPress, testID: testID, style: frame, children: _jsx(X, { size: size, color: color, strokeWidth: 2 }) }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => {
    const { space } = getDensityScale(density);
    return {
        chip: {
            alignItems: "stretch",
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            borderRadius: radii.md,
            borderWidth: borders.width,
            flexDirection: "row",
            flexShrink: 1,
            maxWidth: 280,
            minWidth: 0,
        },
        chipHovered: { borderColor: colors.controlBorder },
        chipActive: {
            backgroundColor: colors.accentSoft,
            borderColor: colors.accentText,
        },
        chipOpen: { borderColor: colors.focusRing },
        chipDisabled: {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
        },
        trigger: {
            alignItems: "center",
            flexDirection: "row",
            flexShrink: 1,
            gap: spacing.xs + 2,
            minWidth: 0,
            ...noOutline,
            paddingHorizontal: Math.max(8, space(spacing.md)),
        },
        triggerCompact: {
            justifyContent: "center",
            minWidth: 34,
            paddingHorizontal: spacing.sm,
        },
        triggerBesideClear: { paddingRight: spacing.xxs },
        icon: { flexShrink: 0 },
        label: { flexShrink: 1 },
        value: { fontWeight: "600" },
        more: { flexShrink: 0 },
        clear: {
            alignItems: "center",
            alignSelf: "stretch",
            borderRadius: radii.sm,
            justifyContent: "center",
        },
    };
});
