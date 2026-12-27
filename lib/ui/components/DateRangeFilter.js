"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import CalendarRange from "lucide-react-native/icons/calendar-range";
import Check from "lucide-react-native/icons/check";
import X from "lucide-react-native/icons/x";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webProps } from "../platform/web.js";
import { splitIconStyle, useSlots, } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getChipHeight, textSize } from "../tokens/scales.js";
import { addDays, anyDate, dateRangePresets, formatDateOnly, formatDateRange, getToday, isSameRange, isWithinBounds, shiftDateRange, } from "../utils/dateOnly.js";
import { Button } from "./Button.js";
import { Calendar } from "./Calendar.js";
import { ChipPressable, useChipRowInset } from "./ChipPressable.js";
import { calendarPanelSize } from "./DateField.js";
import { IconButton } from "./IconButton.js";
import { PickerField } from "./PickerField.js";
import { ScrollRow } from "./ScrollRow.js";
import { Text } from "./Text.js";
export const DateRangeFilter = ({ mode = "range", value, onValueChange, presets = dateRangePresets, min, max, today = getToday(), weekStartsOn, stepper = true, stepDays, styles: slotStyles, style, ...field }) => {
    const { spacing } = useTheme();
    const { isWide } = useResponsive();
    const slot = useSlots("DateRangeFilter", slotStyles, "Select");
    const { isOpen, close, getTriggerProps } = useDisclosure({
        closeOnEscape: false, // The panel's own layer does this.
        onOpenChange: (open) => {
            if (!open)
                field.onClose?.();
        },
    });
    const isRange = mode === "range";
    const bounds = { min, max };
    const toValue = (date) => ({
        start: date,
        end: mode === "day" ? date : null,
    });
    const days = stepDays === undefined ? undefined : Math.max(1, Math.round(stepDays));
    const shift = (direction) => {
        if (isRange)
            return shiftDateRange(value, direction, days);
        return toValue(value.start === null
            ? today
            : addDays(value.start, direction * (days ?? 1)));
    };
    const step = (direction) => {
        const target = shift(direction);
        const [edge, unit] = [
            direction === 1
                ? (target?.start ?? target?.end)
                : (target?.end ?? target?.start),
            days !== undefined && days > 1
                ? `${days} days`
                : isRange && days === undefined
                    ? "range"
                    : "day",
        ];
        return {
            label: `${direction === 1 ? "Next" : "Previous"} ${unit}`,
            disabled: edge == null || !isWithinBounds(edge, bounds),
            onPress: () => {
                if (target)
                    onValueChange(target);
            },
        };
    };
    const isAny = isSameRange(value, anyDate);
    const placeholder = field.placeholder ?? (isRange ? "Any date" : "Pick a day");
    const chooseDay = (date) => {
        onValueChange(toValue(date));
        close();
    };
    const panel = isRange ? (_jsx(DateRangePanel, { value: value, onValueChange: onValueChange, presets: presets, min: min, max: max, today: today, weekStartsOn: weekStartsOn, slot: slot, beside: isWide })) : (_jsxs(_Fragment, { children: [_jsx(Calendar, { value: value.start, onValueChange: chooseDay, min: min, max: max, today: today, weekStartsOn: weekStartsOn, autoFocus: isWeb && isWide }), _jsx(Button, { variant: "ghost", size: "sm", fullWidth: true, disabled: !isWithinBounds(today, bounds), onPress: () => chooseDay(today), children: "Today" })] }));
    return (_jsx(PickerField, { field: { ...field, placeholder }, icon: CalendarRange, text: describeDateRange(value, isRange ? presets : [], today, weekStartsOn), isOpen: isOpen, onClose: close, triggerProps: {
            ...getTriggerProps(),
            ...webProps({ "aria-haspopup": "dialog" }),
        }, onClear: field.clearable && !isAny ? () => onValueChange(anyDate) : undefined, previous: stepper ? step(-1) : undefined, next: stepper ? step(1) : undefined, slot: slot, style: style, panelSize: isRange ? getRangePanelSize(presets.length > 0) : calendarPanelSize, footer: isRange ? _jsx(Button, { onPress: close, children: "Done" }) : undefined, children: isWide ? (_jsx(ScrollView, { contentContainerStyle: { padding: spacing.sm }, children: panel })) : (panel) }));
};
/** Room for the panel in a popover, with or without the preset column. */
export const getRangePanelSize = (hasPresets) => ({
    minWidth: hasPresets ? 468 : 312,
    maxHeight: 400,
});
/** A range in words: its preset's name, or its days. Null for any date. */
export const describeDateRange = (value, presets = dateRangePresets, today = getToday(), weekStartsOn) => {
    if (isSameRange(value, anyDate))
        return null;
    const preset = presets.find(({ getRange }) => isSameRange(getRange(today, weekStartsOn), value));
    return preset?.label ?? formatDateRange(value);
};
/** Presets, the two ends and a calendar. A `FilterBar` facet uses it too. */
export const DateRangePanel = ({ value, onValueChange, presets = dateRangePresets, min, max, today = getToday(), weekStartsOn, slot, beside, }) => {
    const styles = useStyles();
    const rowInset = useChipRowInset();
    const [bound, setBound] = useState("start");
    // Two presets can mean the same days. The one a person tapped gets the mark.
    const [tapped, setTapped] = useState(null);
    const matching = presets.filter(({ getRange }) => isSameRange(getRange(today, weekStartsOn), value));
    const active = matching.find(({ id }) => id === tapped) ?? matching[0];
    const chooseDay = (date) => {
        const { start, end } = value;
        if (bound === "start") {
            onValueChange({
                start: date,
                end: end !== null && end < date ? null : end,
            });
            setBound("end");
        }
        else if (start !== null && date < start) {
            // An end before the start means a new start.
            onValueChange({ start: date, end: null });
        }
        else {
            onValueChange({ start, end: date });
            setBound("start");
        }
    };
    const presetButtons = presets.map((preset) => (_jsx(Preset, { label: preset.label, active: preset === active, slot: slot, beside: beside, onPress: () => {
            setTapped(preset.id);
            setBound("start");
            onValueChange(preset.getRange(today, weekStartsOn));
        } }, preset.id)));
    return (_jsxs(View, { style: beside ? styles.beside : styles.stacked, children: [presets.length > 0 &&
                (beside ? (_jsx(View, { role: "group", "aria-label": "Quick ranges", style: slot("presets", [styles.presets, styles.presetsBeside]), children: presetButtons })) : (_jsx(ScrollRow, { style: [styles.presetsScroll, rowInset], contentStyle: styles.presetsScrollContent, children: _jsx(View, { role: "group", "aria-label": "Quick ranges", style: slot("presets", styles.presetsLine), children: presetButtons }) }))), _jsxs(View, { style: styles.main, children: [_jsx(View, { style: styles.bounds, children: ["start", "end"].map((name) => (_jsx(BoundBox, { name: name, date: value[name], active: bound === name, slot: slot, onPress: () => setBound(name), onClear: () => {
                                setBound(name);
                                onValueChange({ ...value, [name]: null });
                            } }, name))) }), _jsx(Calendar, { value: value[bound], onValueChange: chooseDay, range: value, min: min, max: max, today: today, weekStartsOn: weekStartsOn })] })] }));
};
const Preset = ({ label, active, slot, beside, onPress, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const { touch } = useResponsive();
    const { row } = getDensityScale(density);
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const ink = active ? colors.accentText : colors.text;
    const labelStyle = slot(["presetLabel", active && "presetLabelActive"], [styles.presetLabel, active && styles.presetLabelActive, { color: ink }]);
    const pressProps = {
        ...interactionProps,
        ...webProps({ "aria-pressed": active }),
        role: "button",
        "aria-label": label,
        onPress,
    };
    const style = slot(["preset", active && "presetActive"], [
        styles.preset,
        beside
            ? { minHeight: touch ? row.touch : row.pointer }
            : [styles.presetChip, { height: getChipHeight(touch, density) }],
        hovered && styles.presetHovered,
        active && styles.presetActive,
        active && !beside && styles.presetChipActive,
        focusRing,
    ]);
    const content = (_jsxs(_Fragment, { children: [_jsx(Text, { numberOfLines: 1, style: labelStyle, children: label }), active && (_jsx(Check, { size: 14, color: splitIconStyle(labelStyle, ink).color, strokeWidth: 2.5 }))] }));
    return beside ? (_jsx(Pressable, { ...pressProps, style: style, children: content })) : (_jsx(ChipPressable, { ...pressProps, style: style, children: content }));
};
const boundNames = {
    start: { label: "From", clear: "Clear the first day" },
    end: { label: "To", clear: "Clear the last day" },
};
const BoundBox = ({ name, date, active, slot, onPress, onClear, }) => {
    const styles = useStyles();
    const { focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const { label, clear } = boundNames[name];
    const text = date === null ? "Any" : formatDateOnly(date);
    return (_jsxs(View, { style: slot(["bound", active && "boundActive"], [styles.bound, active && styles.boundActive, focusRing]), children: [_jsxs(Pressable, { ...interactionProps, ...webProps({ "aria-pressed": active }), role: "button", "aria-label": `${label}: ${text}`, onPress: onPress, style: styles.boundPress, children: [_jsx(Text, { variant: "caption", tone: "subtle", style: slot("boundLabel"), children: label }), _jsx(Text, { variant: "label", tabular: true, numberOfLines: 2, tone: date === null ? "subtle" : "default", style: slot("boundValue"), children: text })] }), date !== null && (_jsx(IconButton, { icon: X, size: "sm", "aria-label": clear, onPress: onClear }))] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
    const side = getDensityScale(density).space(spacing.xl);
    return {
        beside: { flexDirection: "row", gap: spacing.md },
        stacked: { gap: spacing.md },
        main: { flex: 1, gap: spacing.sm, minWidth: 0 },
        presets: { gap: spacing.xxs },
        presetsBeside: {
            borderRightColor: colors.border,
            borderRightWidth: borders.width,
            paddingRight: spacing.sm,
            width: 148,
        },
        presetsLine: { flexDirection: "row", gap: spacing.sm },
        // Runs to the edges of the sheet, so the line is cut off where it ends.
        presetsScroll: { marginHorizontal: -side },
        presetsScrollContent: { paddingHorizontal: side },
        preset: {
            alignItems: "center",
            borderColor: "transparent",
            borderRadius: radii.md,
            borderWidth: borders.width,
            flexDirection: "row",
            gap: spacing.xs,
            justifyContent: "space-between",
            paddingHorizontal: spacing.sm,
        },
        presetChip: {
            borderColor: colors.borderStrong,
            borderRadius: radii.full,
            paddingHorizontal: spacing.md,
        },
        presetChipActive: { borderColor: colors.accentText },
        presetHovered: { backgroundColor: colors.surfaceHover },
        presetActive: { backgroundColor: colors.accentSoft },
        presetLabel: { flexShrink: 1, ...textSize(typography.control) },
        presetLabelActive: { fontWeight: "600" },
        bounds: { flexDirection: "row", gap: spacing.sm },
        bound: {
            alignItems: "center",
            borderColor: colors.border,
            borderRadius: radii.md,
            borderWidth: borders.width,
            flex: 1,
            flexDirection: "row",
            minHeight: 48,
            minWidth: 0,
        },
        boundActive: { borderColor: colors.focusRing },
        boundPress: {
            flex: 1,
            minWidth: 0,
            outlineWidth: 0,
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xs,
        },
    };
});
