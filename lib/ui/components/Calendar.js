"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import ChevronsLeft from "lucide-react-native/icons/chevrons-left";
import ChevronsRight from "lucide-react-native/icons/chevrons-right";
import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { addDays, addMonths, clampDate, endOfMonth, formatDateOnly, getMonthGrid, getToday, isInDateRange, isWithinBounds, startOfMonth, startOfWeek, weekdayNames, } from "../utils/dateOnly.js";
import { IconButton } from "./IconButton.js";
import { Text } from "./Text.js";
/**
 * One month of days. Arrow keys move a day or a week, Page Up and Page Down move
 * a month, and Home and End go to the ends of the week.
 */
export const Calendar = ({ value, onValueChange, range, min, max, today = getToday(), weekStartsOn = 0, autoFocus = false, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("Calendar", slotStyles);
    const bounds = { min, max };
    // The day the keyboard is on. It also decides which month shows.
    const [current, setCurrent] = useState(() => clampDate(value ?? range?.start ?? range?.end ?? today, bounds));
    // A new value from outside, such as a preset, brings its month into view.
    const [shownValue, setShownValue] = useState(value);
    if (value !== shownValue) {
        setShownValue(value);
        if (value !== null)
            setCurrent(value);
    }
    const days = useRef(new Map());
    const shouldFocus = useRef(autoFocus);
    useEffect(() => {
        if (!shouldFocus.current)
            return;
        shouldFocus.current = false;
        days.current.get(current)?.focus();
    }, [current]);
    const weeks = getMonthGrid(current, weekStartsOn);
    const month = current.slice(0, 7);
    const canShow = (date) => (min === undefined || endOfMonth(date) >= min) &&
        (max === undefined || startOfMonth(date) <= max);
    const moveMonth = (months) => setCurrent(clampDate(addMonths(current, months), bounds));
    const handleKey = (event) => {
        const weekStart = startOfWeek(current, weekStartsOn);
        const target = {
            ArrowLeft: () => addDays(current, -1),
            ArrowRight: () => addDays(current, 1),
            ArrowUp: () => addDays(current, -7),
            ArrowDown: () => addDays(current, 7),
            PageUp: () => addMonths(current, event.shiftKey ? -12 : -1),
            PageDown: () => addMonths(current, event.shiftKey ? 12 : 1),
            Home: () => weekStart,
            End: () => addDays(weekStart, 6),
        }[event.key];
        if (!target)
            return;
        event.preventDefault();
        const next = clampDate(target(), bounds);
        if (next === current)
            return;
        shouldFocus.current = true;
        setCurrent(next);
    };
    return (_jsxs(View, { style: slot("root", styles.root, style), testID: "calendar", children: [_jsxs(View, { style: slot("header", styles.header), children: [_jsx(MonthButton, { icon: ChevronsLeft, label: "Previous year", disabled: !canShow(addMonths(current, -12)), onPress: () => moveMonth(-12) }), _jsx(MonthButton, { icon: ChevronLeft, label: "Previous month", disabled: !canShow(addMonths(current, -1)), onPress: () => moveMonth(-1) }), _jsx(Text, { variant: "label", align: "center", role: "status", style: slot("title", styles.title), testID: "calendar-title", children: formatDateOnly(current, "month") }), _jsx(MonthButton, { icon: ChevronRight, label: "Next month", disabled: !canShow(addMonths(current, 1)), onPress: () => moveMonth(1) }), _jsx(MonthButton, { icon: ChevronsRight, label: "Next year", disabled: !canShow(addMonths(current, 12)), onPress: () => moveMonth(12) })] }), _jsxs(View, { role: "grid", "aria-label": formatDateOnly(current, "month"), ...webProps({ onKeyDown: handleKey }), children: [_jsx(View, { role: "row", style: styles.week, children: weeks[0]?.map((_, index) => {
                            const name = weekdayNames[(index + weekStartsOn) % 7] ?? "";
                            return (_jsx(View, { role: "columnheader", "aria-label": name, style: styles.cell, children: _jsx(Text, { variant: "caption", tone: "subtle", align: "center", style: slot("weekday", styles.weekday), children: name.slice(0, 2) }) }, name));
                        }) }), weeks.map((week) => (_jsx(View, { role: "row", style: styles.week, children: week.map((date) => {
                            const isEnd = date === range?.start || date === range?.end;
                            return (_jsx(Day, { ref: (node) => {
                                    if (node)
                                        days.current.set(date, node);
                                    else
                                        days.current.delete(date);
                                }, date: date, slot: slot, selected: date === value || isEnd, inRange: range !== undefined &&
                                    (range.start !== null || range.end !== null) &&
                                    isInDateRange(date, range), isToday: date === today, outside: date.slice(0, 7) !== month, disabled: !isWithinBounds(date, bounds), focusable: date === current, onPress: () => {
                                    setCurrent(date);
                                    onValueChange(date);
                                } }, date));
                        }) }, week[0])))] })] }));
};
const MonthButton = ({ icon, label, disabled, onPress, }) => (_jsx(IconButton, { icon: icon, size: "sm", "aria-label": label, disabled: disabled, onPress: onPress }));
const Day = ({ date, slot, selected, inRange, isToday, outside, disabled, focusable, onPress, ref, }) => {
    const styles = useStyles();
    const { touch } = useResponsive();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    return (_jsx(View, { ...webProps({ role: "gridcell", "aria-selected": selected }), style: styles.cell, children: _jsx(Pressable, { ...interactionProps, ...webProps({ "aria-current": isToday ? "date" : undefined }), ref: ref, role: "button", "aria-label": `${formatDateOnly(date, "long")}${isToday ? ", today" : ""}`, disabled: disabled, tabIndex: focusable ? 0 : -1, onPress: onPress, testID: `day-${date}`, style: slot([
                "day",
                isToday && "dayToday",
                inRange && "dayInRange",
                selected && "daySelected",
            ], [
                styles.day,
                touch && styles.dayTouch,
                isToday && styles.dayToday,
                hovered && !disabled && styles.dayHovered,
                inRange && styles.dayInRange,
                selected && styles.daySelected,
                focusRing,
            ]), children: _jsx(Text, { variant: "control", tabular: true, tone: disabled || outside ? "subtle" : "default", style: slot(["dayLabel", selected && "dayLabelSelected"], [
                    isToday && styles.dayLabelToday,
                    inRange && styles.dayLabelInRange,
                    selected && styles.dayLabelSelected,
                    disabled && styles.dayLabelDisabled,
                ]), children: Number(date.slice(8)) }) }) }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
    root: { alignSelf: "center", gap: spacing.xs, maxWidth: 336, width: "100%" },
    header: { alignItems: "center", flexDirection: "row" },
    title: { flex: 1, fontWeight: "600" },
    week: { flexDirection: "row" },
    cell: { flex: 1, minWidth: 0, padding: 1 },
    weekday: { paddingVertical: spacing.xs },
    day: {
        alignItems: "center",
        borderColor: "transparent",
        borderRadius: radii.md,
        borderWidth: borders.width,
        height: 32,
        justifyContent: "center",
    },
    dayTouch: { height: 42 },
    dayToday: { borderColor: colors.borderStrong },
    dayHovered: { backgroundColor: colors.surfaceHover },
    dayInRange: { backgroundColor: colors.accentSoft },
    daySelected: { backgroundColor: colors.accent, borderColor: colors.accent },
    dayLabelToday: { fontWeight: "700" },
    dayLabelInRange: { color: colors.accentText },
    dayLabelSelected: { color: colors.onAccent, fontWeight: "700" },
    dayLabelDisabled: { textDecorationLine: "line-through" },
}));
