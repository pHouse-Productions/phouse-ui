"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useCombobox, } from "../hooks/useCombobox.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { describeChoices, FilterChip, summarizeChoices, } from "./filterChipParts.js";
import { FilterOptionList, needsSearch, } from "./FilterOptionList.js";
import { filterOptions } from "./selectOptions.js";
/** Runs the list and gives what `FilterOptionList` needs to draw it. */
export const useFilterOptions = (props) => {
    const { options, selectedOptions, selectAll = false } = props;
    const { searchable, searchPlaceholder, emptyText, createLabel } = props;
    const nameValues = (values) => {
        const named = [...combobox.options, ...combobox.selectedOptions];
        return values.map((value) => named.find((option) => option.value === value) ?? {
            value,
            label: value,
        });
    };
    const change = (values) => {
        if (props.multiple !== false)
            props.onValueChange([...values], nameValues(values));
        else {
            const [option = null] = nameValues(values);
            props.onValueChange(option?.value ?? null, option);
        }
    };
    const combobox = useCombobox({
        options,
        selectedOptions,
        onSearchChange: props.onSearchChange,
        searchFn: props.searchFn,
        searchDebounceMs: props.searchDebounceMs,
        loading: props.loading,
        error: props.error,
        onRetry: props.onRetry,
        onCreate: props.onCreate,
        isOpen: props.isOpen,
        defaultOpen: props.defaultOpen,
        onOpenChange: props.onOpenChange,
        pinSelected: props.multiple !== false,
        ...(props.multiple === false
            ? {
                multiple: false,
                value: props.value,
                onValueChange: (value) => change(value === null ? [] : [value]),
            }
            : { multiple: true, value: props.value, onValueChange: change }),
    });
    const isRemote = props.onSearchChange !== undefined || props.searchFn !== undefined;
    const canSelectAll = selectAll && combobox.multiple && !isRemote;
    return {
        combobox,
        listProps: {
            label: props.label,
            combobox,
            searchable: needsSearch({
                searchable,
                isRemote,
                count: options?.length ?? 0,
            }),
            searchPlaceholder,
            emptyText,
            createLabel,
            canClear: !props.atDefault,
            onSelectAll: canSelectAll
                ? () => {
                    // During a search, "all" means what the search found.
                    const found = filterOptions(options ?? [], combobox.query)
                        .filter(({ disabled }) => !disabled)
                        .map(({ value }) => value);
                    change([...new Set([...combobox.values, ...found])]);
                }
                : undefined,
        },
    };
};
/**
 * A compact toolbar chip that filters by one or more values. It opens a list to
 * search and tick, in a popover on wide screens and a bottom sheet on phones.
 */
export const SearchableFilter = (props) => {
    const { label, icon, clearable = true, compact, disabled, atDefault = false, testID, style, } = props;
    const slot = useSlots("SearchableFilter", props.styles);
    // The list looks like the theme's other lists. The chip does not start there.
    const listSlot = useSlots("SearchableFilter", props.styles, "Select");
    const { combobox, listProps } = useFilterOptions(props);
    const { isOpen, close, multiple, selectedOptions, values } = combobox;
    return (_jsx(FilterChip, { label: label, icon: icon, summary: summarizeChoices(selectedOptions), description: describeChoices(selectedOptions), isOpen: isOpen, onClose: close, triggerProps: {
            ...combobox.getTriggerProps(),
            ...webProps({ "aria-haspopup": "dialog", "aria-controls": undefined }),
        }, atDefault: atDefault, onClear: clearable && !atDefault && values.length > 0
            ? combobox.clear
            : undefined, disabled: disabled, slot: slot, style: style, testID: testID, popoverSlot: (base) => listSlot("popover", base), panelSize: panelSize, scrollable: false, hasDone: multiple, compact: compact, children: _jsx(FilterOptionList, { ...listProps, slot: listSlot, paging: props }) }));
};
const panelSize = { minWidth: 288, maxHeight: 400 };
