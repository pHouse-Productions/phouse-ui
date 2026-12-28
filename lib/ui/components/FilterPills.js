"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getChipHeight } from "../tokens/scales.js";
import { ChipPressable, useChipRowInset } from "./ChipPressable.js";
import { ScrollRow } from "./ScrollRow.js";
import { Text } from "./Text.js";
/** One-tap filter row. Scrolls sideways when it runs out of room. */
export const FilterPills = (props) => {
    const { "aria-label": ariaLabel, options, allLabel = "All", clearable = false, styles: slotStyles, style, } = props;
    const styles = useStyles();
    const singleValue = !props.multiple ? (props.value ?? null) : null;
    const isSelected = (value) => props.multiple ? props.value.includes(value) : singleValue === value;
    const press = (value) => {
        if (!props.multiple)
            props.onValueChange(clearable && singleValue === value ? null : value);
        else if (props.value.includes(value))
            props.onValueChange(props.value.filter((item) => item !== value));
        else
            props.onValueChange([...props.value, value]);
    };
    const slot = useSlots("FilterPills", slotStyles);
    const rowInset = useChipRowInset();
    return (_jsx(ScrollRow, { style: rowInset, children: _jsxs(View, { role: "group", "aria-label": ariaLabel, style: slot("root", styles.row, style), children: [allLabel !== null && (_jsx(Pill, { slot: slot, label: allLabel, selected: props.multiple ? props.value.length === 0 : singleValue === null, onPress: () => props.multiple
                        ? props.onValueChange([])
                        : props.onValueChange(null) })), options.map((option) => (_jsx(Pill, { slot: slot, label: option.label, count: option.count, selected: isSelected(option.value), onPress: () => press(option.value) }, option.value)))] }) }));
};
const Pill = ({ slot, label, count, selected, onPress, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const { touch } = useResponsive();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const pillStyle = slot(["pill", selected && "pillSelected"], [
        styles.pill,
        { height: getChipHeight(touch, density) },
        hovered && styles.pillHovered,
        selected && styles.pillSelected,
        focusRing,
    ]);
    const labelStyle = slot(["label", selected && "labelSelected"], {
        color: selected ? colors.accentText : colors.textMuted,
    });
    return (_jsxs(ChipPressable, { ...interactionProps, ...webProps({ "aria-pressed": selected }), role: "button", "aria-label": count === undefined ? label : `${label}, ${count}`, onPress: onPress, style: pillStyle, children: [_jsx(Text, { variant: "label", style: labelStyle, children: label }), count !== undefined && (_jsx(Text, { variant: "caption", tabular: true, style: slot(["count", selected && "countSelected"], {
                    color: selected ? colors.accentText : colors.textSubtle,
                }), children: count }))] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => ({
    row: { flexDirection: "row", gap: spacing.xs },
    pill: {
        alignItems: "center",
        borderColor: "transparent",
        borderRadius: radii.full,
        borderWidth: borders.width,
        flexDirection: "row",
        gap: 6,
        paddingHorizontal: getDensityScale(density).space(spacing.md),
    },
    pillHovered: { backgroundColor: colors.surfaceHover },
    pillSelected: {
        backgroundColor: colors.accentSoft,
        borderColor: colors.accentSoft,
    },
}));
