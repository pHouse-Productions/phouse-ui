"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { View } from "react-native";
import { useCombobox, } from "../hooks/useCombobox.js";
import { useResponsive } from "../platform/useResponsive.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { CreateRow, SearchStatus } from "./comboboxParts.js";
import { PickerField } from "./PickerField.js";
import { RemovableChip } from "./RemovableChip.js";
import { OptionList } from "./Select.js";
/**
 * Picks one or more records from a list your server searches. With `multiple`,
 * picks show as chips that stay while the search changes.
 */
export const Combobox = (props) => {
    const { label, helperText, fieldError, required, placeholder, clearable = false, disabled = false, invalid, size, testID, createLabel = (query) => `Create “${query}”`, emptyText, searchPlaceholder = "Search", styles: slotStyles, style, } = props;
    const styles = useStyles();
    const { isWide } = useResponsive();
    const slot = useSlots("Combobox", slotStyles, "Select");
    // Chips look the same as the ones above a list.
    const filterSlot = useSlots("FilterBar", undefined);
    const combobox = useCombobox(props);
    const { multiple, selectedOptions, values } = combobox;
    const name = props["aria-label"] ?? label ?? placeholder ?? "Options";
    const first = selectedOptions[0];
    const chips = multiple && values.length > 0 && (_jsx(View, { role: "group", "aria-label": `Selected ${name.toLowerCase()}`, style: styles.chips, children: selectedOptions.map((option) => (_jsx(RemovableChip, { label: option.label, actionLabel: `Remove ${option.label}`, compact: true, disabled: disabled, chipStyle: (base) => slot("chip", filterSlot("chip", base)), labelStyle: (base) => slot("chipLabel", filterSlot("chipLabel", base)), onRemove: () => combobox.removeValue(option.value) }, option.value))) }));
    const fallback = multiple ? "Add" : "Select";
    return (_jsx(PickerField, { field: {
            label,
            helperText,
            "aria-label": props["aria-label"],
            error: fieldError,
            invalid,
            required,
            placeholder: placeholder ?? fallback,
            disabled,
            size,
            testID,
        }, text: multiple ? null : (first?.label ?? null), spokenText: selectedOptions.map((option) => option.label).join(", ") || undefined, chips: chips, isOpen: combobox.isOpen, onClose: combobox.close, triggerProps: combobox.getTriggerProps(), onClear: clearable && values.length > 0 ? combobox.clear : undefined, measureKey: values.join(), slot: slot, style: style, scrollable: false, footer: multiple ? _jsx(Button, { onPress: combobox.close, children: "Done" }) : undefined, children: _jsx(OptionList, { name: name, select: combobox, slot: slot, searchable: true, searchPlaceholder: searchPlaceholder, emptyText: combobox.isSearching || combobox.error || combobox.canCreate
                ? null
                : (emptyText ??
                    (combobox.query.trim() === ""
                        ? "Nothing to choose from"
                        : undefined)), before: _jsxs(_Fragment, { children: [!isWide && chips && _jsx(View, { style: styles.sheetChips, children: chips }), _jsx(SearchStatus, { combobox: combobox, frameStyle: (base) => slot("status", base), textStyle: (base) => slot("statusText", base) })] }), after: combobox.canCreate && (_jsx(CreateRow, { combobox: combobox, label: createLabel(combobox.query.trim()), frameStyle: (active, base) => slot(["createOption", active && "optionActive"], base), labelStyle: (base) => slot("createLabel", base) })) }) }));
};
const useStyles = createThemedStyles(({ spacing }) => ({
    chips: {
        flexDirection: "row",
        flexShrink: 1,
        flexWrap: "wrap",
        gap: spacing.xs,
        maxWidth: "100%",
        paddingVertical: spacing.xs,
    },
    sheetChips: { paddingHorizontal: spacing.xl, paddingTop: spacing.xs },
}));
