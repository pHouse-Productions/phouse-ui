"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import { ScrollView } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { useTheme } from "../theme/ThemeProvider.js";
import { addDays, clampDate, formatDateOnly, getToday, isDateOnly, isWithinBounds, } from "../utils/dateOnly.js";
import { Button } from "./Button.js";
import { Calendar } from "./Calendar.js";
import { PickerField } from "./PickerField.js";
/** Room for a calendar in a popover. */
export const calendarPanelSize = { minWidth: 296, maxHeight: 344 };
/** One calendar date. It works in Expo Go, because it needs no native module. */
export const DateField = ({ value, onValueChange, min, max, today = getToday(), weekStartsOn, stepper = false, styles: slotStyles, style, ...field }) => {
    const { placeholder = "Select a date", clearable, onClose } = field;
    const { spacing } = useTheme();
    const { isWide } = useResponsive();
    const slot = useSlots("DateField", slotStyles, "Select");
    const { isOpen, close, getTriggerProps } = useDisclosure({
        closeOnEscape: false, // The panel's own layer does this.
        onOpenChange: (open) => {
            if (!open)
                onClose?.();
        },
    });
    const bounds = { min, max };
    // Old records can hold text that is no date. Show it, and let people replace it.
    const date = value !== null && isDateOnly(value) ? value : null;
    const step = (days, label) => {
        const target = date === null ? today : addDays(date, days);
        return {
            label,
            disabled: !isWithinBounds(target, bounds),
            onPress: () => onValueChange(target),
        };
    };
    const choose = (next) => {
        onValueChange(next);
        close();
    };
    const calendar = (_jsxs(_Fragment, { children: [_jsx(Calendar, { value: date, onValueChange: choose, min: min, max: max, today: today, weekStartsOn: weekStartsOn, autoFocus: isWeb && isWide }), _jsx(Button, { variant: "ghost", size: "sm", fullWidth: true, disabled: !isWithinBounds(today, bounds), onPress: () => choose(clampDate(today, bounds)), children: "Today" })] }));
    return (_jsx(PickerField, { field: { ...field, placeholder }, icon: CalendarDays, text: value === null || value === "" ? null : formatDateOnly(value), isOpen: isOpen, onClose: close, triggerProps: {
            ...getTriggerProps(),
            ...webProps({ "aria-haspopup": "dialog" }),
        }, onClear: clearable && value ? () => onValueChange(null) : undefined, previous: stepper ? step(-1, "Previous day") : undefined, next: stepper ? step(1, "Next day") : undefined, slot: slot, style: style, panelSize: calendarPanelSize, children: isWide ? (_jsx(ScrollView, { contentContainerStyle: { padding: spacing.sm }, children: calendar })) : (calendar) }));
};
