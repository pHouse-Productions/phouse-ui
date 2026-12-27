"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import Clock from "lucide-react-native/icons/clock";
import { useSelect } from "../hooks/useSelect.js";
import { useSlots } from "../theme/slots.js";
import { compareDates, formatTimeOnly, getTimeOptions, isTimeOnly, } from "../utils/dateOnly.js";
import { PickerField } from "./PickerField.js";
import { OptionList } from "./Select.js";
/** One time of day, picked from a list. */
export const TimeField = ({ value, onValueChange, stepMinutes, min, max, startAt = "09:00", styles: slotStyles, style, ...field }) => {
    const { placeholder = "Select a time", clearable, onClose } = field;
    const slot = useSlots("TimeField", slotStyles, "Select");
    const steps = getTimeOptions({ stepMinutes, min, max });
    // A saved time between two steps, such as 9:07, stays in the list.
    const times = value !== null && isTimeOnly(value) && !steps.includes(value)
        ? [...steps, value].sort(compareDates)
        : steps;
    const select = useSelect({
        options: times.map((time) => ({
            value: time,
            label: formatTimeOnly(time),
        })),
        value,
        onValueChange,
        startValue: times.find((time) => time >= startAt) ?? times[0],
        onOpenChange: (open) => {
            if (!open)
                onClose?.();
        },
        closeOnEscape: false, // The panel's own layer does this.
    });
    return (_jsx(PickerField, { field: { ...field, placeholder }, icon: Clock, text: value === null || value === "" ? null : formatTimeOnly(value), isOpen: select.isOpen, onClose: select.close, triggerProps: select.getTriggerProps(), onClear: clearable && value ? () => onValueChange(null) : undefined, slot: slot, style: style, scrollable: false, children: _jsx(OptionList, { name: field["aria-label"] ?? field.label ?? placeholder, select: select, slot: slot, emptyText: "No times to choose from" }) }));
};
