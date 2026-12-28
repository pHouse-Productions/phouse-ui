"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useFilterBar, } from "../hooks/useFilterBar.js";
import { keyboardScrollProps } from "../keyboard/keyboard.js";
import { useBreakpoint, useResponsive } from "../platform/useResponsive.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { useChipRowInset } from "./ChipPressable.js";
import { Collapsible } from "./Collapsible.js";
import { describeDateRange, getRangePanelSize } from "./DateRangeFilter.js";
import { FacetRange } from "./FacetRange.js";
import { FilterBarContext, useFacetSelection, useFilterBarContext, } from "./filterBarContext.js";
import { FilterChip, ToggleChip } from "./filterChipParts.js";
import { getDefaultValues, } from "./filterModel.js";
import { FilterPills } from "./FilterPills.js";
import { FilterSearch } from "./FilterSearch.js";
import { fitToolbar, getFacetIcon, isPinned, } from "./filterToolbar.js";
import { FilterTray } from "./FilterTray.js";
import { useListControls } from "./listControls.js";
import { Presence } from "./Presence.js";
import { RemovableChip } from "./RemovableChip.js";
import { useOwnWidth } from "./ResponsiveGrid.js";
import { SearchableFilter } from "./SearchableFilter.js";
import { TableTools } from "./tableTools.js";
import { Heading } from "./Text.js";
const noFacets = { facets: [] };
/**
 * Search and filters above a list. Each filter is a compact chip that opens its
 * own list. Phones get one button and a bottom sheet.
 */
export const FilterBar = (props) => {
    const { searchable = true, searchPlaceholder = "Search", searchDebounceMs = 0, presentation = "popover", activeFilters = "clear", chipLayout, trayLabel, resultCount, actions, styles: slotStyles, style, } = props;
    const own = useFilterBar(props.filters ? noFacets : props);
    const filters = props.filters ?? own;
    const styles = useStyles();
    const slot = useSlots("FilterBar", slotStyles);
    const { spacing } = useTheme();
    const chipRowInset = useChipRowInset();
    const { isCompact } = useBreakpoint();
    const { width, onLayout } = useOwnWidth();
    const [actionsWidth, setActionsWidth] = useState(0);
    const controls = useListControls(filters.controls);
    const isPills = presentation === "pills";
    const hasTray = isCompact && !isPills;
    const hasChips = filters.chips.length > 0;
    const pinnedFacets = hasTray ? filters.facets.filter(isPinned) : [];
    // A pinned chip shows its own value, so the line below does not repeat it.
    const listedChips = filters.chips.filter(({ facetKey }) => !pinnedFacets.some(({ key }) => key === facetKey));
    const chipFacets = hasTray
        ? []
        : filters.facets.filter((facet) => !isPills || !isPlain(facet));
    const pillFacets = isPills ? filters.facets.filter(isPlain) : [];
    const { compactChips, narrowTools } = fitToolbar({
        width,
        hasSearch: searchable,
        labels: chipFacets.map(({ label }) => label),
        hasDisplay: controls.display !== null,
        hasRefresh: controls.refresh !== null,
        actionsWidth: actions ? actionsWidth : 0,
        chipLayout,
    });
    const hasTools = !hasTray && (controls.display !== null || controls.refresh !== null);
    const showsChipLine = activeFilters === "chips" || hasTray;
    const hasTrayContent = filters.facets.length > pinnedFacets.length ||
        controls.sort !== null ||
        controls.display !== null;
    const clearAll = (_jsx(Button, { variant: "ghost", size: showsChipLine ? "sm" : "toolbar", onPress: filters.clearAll, testID: "filter-clear", children: "Clear all" }));
    return (_jsx(FilterBarContext.Provider, { value: {
            filters,
            slot,
            chipStyles: {
                root: slot("trigger"),
                rootActive: slot("triggerActive"),
                popover: slot("popover"),
                option: slot("option"),
                optionSelected: slot("optionSelected"),
                optionLabel: slot("optionLabel"),
            },
            resultCount,
            trayLabel,
        }, children: _jsxs(View, { role: "group", "aria-label": "Search and filters", style: slot("root", styles.root, style), children: [_jsxs(View, { style: slot("toolbar", [
                        styles.toolbar,
                        !hasTray && styles.toolbarWrap,
                    ]), onLayout: onLayout, testID: "filter-toolbar", children: [searchable && (_jsx(View, { style: slot("search", isCompact ? styles.searchNarrow : styles.searchWide), children: _jsx(FilterSearch, { placeholder: searchPlaceholder, value: filters.search, onChange: filters.setSearch, debounceMs: searchDebounceMs, clearCount: filters.clearCount }) })), hasTray && hasTrayContent && _jsx(FilterTray, {}), chipFacets.map((facet) => (_jsx(AnyChip, { facet: facet, compact: compactChips }, facet.key))), !showsChipLine && (_jsx(Presence, { visible: hasChips, animateOnMount: false, children: clearAll })), hasTools && (_jsx(View, { style: styles.tools, children: _jsx(TableTools, { display: controls.display, refresh: isCompact ? null : controls.refresh, narrow: narrowTools }) })), actions && (_jsx(View, { role: "group", "aria-label": "List actions", style: slot("actions", [
                                styles.actions,
                                !hasTools && styles.tools,
                            ]), onLayout: ({ nativeEvent }) => setActionsWidth(nativeEvent.layout.width), testID: "filter-actions", children: actions }))] }), pinnedFacets.length > 0 && (_jsx(View, { role: "group", "aria-label": "Pinned filters", style: styles.pinned, testID: "filter-pinned", children: pinnedFacets.map((facet) => (_jsx(AnyChip, { facet: facet, compact: chipLayout === "compact" }, facet.key))) })), pillFacets.map((facet) => (_jsx(FacetPills, { facet: facet }, facet.key))), showsChipLine && (_jsx(Collapsible, { open: hasChips, gap: spacing.sm, unmountOnCollapse: true, children: hasChips && (_jsxs(View, { role: "group", "aria-label": "Active filters", style: slot("chips", [styles.chips, chipRowInset]), children: [listedChips.map((chip) => (_jsx(RemovableChip, { label: chip.label, actionLabel: `Remove filter ${chip.label}`, compact: true, chipStyle: (base) => slot("chip", base), labelStyle: (base) => slot("chipLabel", base), onRemove: () => filters.removeFilter(chip) }, chip.id))), clearAll] })) }))] }) }));
};
const isPlain = (facet) => facet.kind !== "toggle" &&
    facet.type !== "dateRange" &&
    facet.type !== "async";
const AnyChip = ({ facet, compact, }) => facet.kind === "toggle" ? (_jsx(ToggleFacetChip, { facet: facet, compact: compact })) : facet.type === "dateRange" ? (_jsx(DateRangeChip, { facet: facet, compact: compact })) : (_jsx(FacetChip, { facet: facet, compact: compact }));
const ToggleFacetChip = ({ facet: { key, label, icon }, compact, }) => {
    const { filters, chipStyles } = useFilterBarContext();
    const isOn = filters.isToggled(key);
    return (_jsx(ToggleChip, { label: label, icon: icon, compact: compact, isOn: isOn, onToggle: () => filters.setToggle(key, !isOn), slot: useSlots("SearchableFilter", chipStyles), testID: `filter-${key}` }));
};
const FacetChip = ({ facet, compact, }) => {
    const { chipStyles } = useFilterBarContext();
    const { key, value: _readRow, kind: _kind, type: _type, multiple: _many, pinned: _pinned, defaultValue: _normal, ...rest } = facet;
    return (_jsx(SearchableFilter, { ...rest, ...(facet.type === "async" && { searchable: true }), ...useFacetSelection(facet), icon: compact ? getFacetIcon(facet) : facet.icon, compact: compact, styles: chipStyles, testID: `filter-${key}` }));
};
const DateRangeChip = ({ facet, compact, }) => {
    const { key, label, presets, today } = facet;
    const bar = useFilterBarContext();
    const { filters, chipStyles } = bar;
    const { isWide } = useResponsive();
    const styles = useStyles();
    const slot = useSlots("SearchableFilter", chipStyles);
    const rangeSlot = useSlots("DateRangeFilter", undefined, "Select");
    const { isOpen, close, getTriggerProps } = useDisclosure({
        closeOnEscape: false, // The panel's own layer does this.
    });
    const text = describeDateRange(filters.getDateRange(key), presets, today);
    // On an iPad the popover draws elsewhere, out of the bar's reach.
    const panel = (_jsx(FilterBarContext.Provider, { value: bar, children: _jsx(FacetRange, { facet: facet, beside: isWide }) }));
    return (_jsx(FilterChip, { label: label, icon: getFacetIcon(facet), compact: compact, summary: text === null ? null : { text, more: 0 }, description: text ?? "any date", isOpen: isOpen, onClose: close, triggerProps: {
            ...getTriggerProps(),
            ...webProps({ "aria-haspopup": "dialog", "aria-controls": undefined }),
        }, onClear: () => filters.setFacet(key, null), slot: slot, testID: `filter-${key}`, popoverSlot: (base) => slot("popover", rangeSlot("popover", base)), panelSize: getRangePanelSize(presets?.length !== 0), children: isWide ? (_jsx(ScrollView, { ...keyboardScrollProps, contentContainerStyle: styles.rangePopover, children: panel })) : (panel) }));
};
const FacetPills = ({ facet }) => {
    const { filters, slot } = useFilterBarContext();
    const styles = useStyles();
    const { key, label, options, multiple } = facet;
    const values = filters.selection[key] ?? [];
    return (_jsxs(View, { style: slot("facet", styles.pillRow), children: [_jsx(Heading, { level: 3, variant: "label", style: slot("facetTitle"), children: label }), multiple ? (_jsx(FilterPills, { "aria-label": label, options: options, multiple: true, value: values, onValueChange: (next) => filters.setFacet(key, next) })) : (_jsx(FilterPills, { "aria-label": label, options: options, 
                // With a normal choice, no choice at all is not on offer.
                allLabel: getDefaultValues(facet).length > 0 ? null : undefined, value: values[0] ?? null, onValueChange: (next) => filters.setFacet(key, next) }))] }));
};
const useStyles = createThemedStyles(({ spacing }) => ({
    root: { alignSelf: "stretch", gap: spacing.sm },
    toolbar: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
    toolbarWrap: { flexWrap: "wrap" },
    pinned: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
    searchNarrow: { flex: 1, minWidth: 0 },
    searchWide: { flexBasis: 200, flexGrow: 1, maxWidth: 360, minWidth: 200 },
    tools: { marginLeft: "auto" },
    actions: {
        alignItems: "center",
        flexDirection: "row",
        flexShrink: 0,
        gap: spacing.sm,
    },
    rangePopover: { padding: spacing.sm },
    pillRow: { alignItems: "center", flexDirection: "row", gap: spacing.md },
    chips: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.xs,
    },
}));
