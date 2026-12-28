"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowUpDown from "lucide-react-native/icons/arrow-up-down";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Columns3 from "lucide-react-native/icons/columns-3";
import LayoutGrid from "lucide-react-native/icons/layout-grid";
import ListFilter from "lucide-react-native/icons/list-filter";
import X from "lucide-react-native/icons/x";
import { useEffect, useEffectEvent, useRef, useState, } from "react";
import { Pressable, ScrollView, View, } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { keyboardScrollProps } from "../keyboard/keyboard.js";
import { useDismissLayer } from "../platform/useDismissLayer.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useCssTransition } from "../platform/useMotion.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getControlHeight, textSize } from "../tokens/scales.js";
import { BottomSheet } from "./BottomSheet.js";
import { Button } from "./Button.js";
import { describeDateRange } from "./DateRangeFilter.js";
import { FacetRange } from "./FacetRange.js";
import { FilterBarContext, useFacetSelection, useFilterBarContext, } from "./filterBarContext.js";
import { describeChoices, summarizeChoices } from "./filterChipParts.js";
import { isAtDefault, } from "./filterModel.js";
import { FilterOptionList, needsSearch } from "./FilterOptionList.js";
import { getFacetIcon, isPinned } from "./filterToolbar.js";
import { HeightTransition } from "./HeightTransition.js";
import { IconButton } from "./IconButton.js";
import { useListControls } from "./listControls.js";
import { nameRecords } from "./recordNoun.js";
import { Presence } from "./Presence.js";
import { useFilterOptions } from "./SearchableFilter.js";
import { SlotIcon } from "./SlotIcon.js";
import { Switch } from "./Switch.js";
import { ColumnList, DirectionSwitch, SortList, ViewSwitch, } from "./tableTools.js";
import { Heading, Text } from "./Text.js";
/** Screens that belong to the table instead of a filter. */
const sortStep = "$sort";
const columnsStep = "$columns";
/**
 * One button for every filter, on phones. Its sheet has the table's sort first,
 * then the filters, then the columns. A press on one slides to its choices and
 * back.
 */
export const FilterTray = () => {
    const bar = useFilterBarContext();
    const { filters, resultCount, trayLabel } = bar;
    const { sort, display, noun } = useListControls(filters.controls);
    const styles = useStyles();
    const { colors, motion } = useTheme();
    const sheetSlot = useSlots("BottomSheet", undefined);
    const { isOpen, open, close, id } = useDisclosure({
        closeOnEscape: false, // The sheet does this with its focus trap.
    });
    const [step, setStep] = useState(null);
    // The first screen comes with the sheet. Later ones slide in.
    const [hasMoved, setMoved] = useState(false);
    const facets = filters.facets.filter((item) => !isPinned(item));
    const facet = facets.filter(hasChoices).find(({ key }) => key === step);
    const isFirst = !facet &&
        !(step === sortStep && sort) &&
        !(step === columnsStep && display);
    const home = sort ? "Filters & sort" : "Filters";
    const title = facet?.label ??
        (isFirst ? home : step === sortStep ? "Sort by" : "Columns");
    const go = (next) => {
        setMoved(true);
        setStep(next);
    };
    const back = () => go(null);
    // Escape and the Android back button leave a filter before the sheet.
    useDismissLayer({
        active: isOpen && !isFirst,
        onDismiss: back,
    });
    const start = () => {
        setStep(null);
        setMoved(false);
        open();
    };
    // The table's "Sorted by" line opens this sheet too.
    const openFromTable = useEffectEvent(start);
    const { controls } = filters;
    useEffect(() => {
        controls.setTray(() => openFromTable());
        return () => controls.setTray(null);
    }, [controls]);
    const backButton = useRef(null);
    const rows = useRef(new Map());
    const lastStep = useRef(step);
    const moveFocus = useEffectEvent(() => {
        const left = lastStep.current;
        lastStep.current = step;
        if (!isWeb || !isOpen || left === step)
            return;
        if (step !== null)
            backButton.current?.focus();
        else if (left !== null)
            rows.current.get(left)?.focus();
    });
    useEffect(() => moveFocus(), [step]);
    const rowRef = (key) => (node) => {
        if (node)
            rows.current.set(key, node);
        else
            rows.current.delete(key);
    };
    const sortedBy = sort?.options.find(({ key }) => key === sort.value?.key);
    const firstScreen = (_jsx(ScrollView, { style: styles.scroll, ...keyboardScrollProps, children: _jsxs(View, { style: styles.rows, children: [sort && (_jsxs(View, { style: styles.split, children: [_jsx(TrayRow, { ref: rowRef(sortStep), icon: ArrowUpDown, label: "Sort by", value: sortedBy?.label ?? "Any order", description: sortedBy?.label ?? "any order", active: false, onPress: () => go(sortStep), testID: "filter-row-sort", style: styles.splitRow }), _jsx(DirectionSwitch, { sort: sort, short: true })] })), facets.map((item) => hasChoices(item) ? (_jsx(FacetRow, { facet: item, ref: rowRef(item.key), onPress: () => go(item.key) }, item.key)) : (_jsx(ToggleRow, { facet: item }, item.key))), display && (_jsxs(_Fragment, { children: [_jsx(TrayRow, { ref: rowRef(columnsStep), icon: Columns3, label: "Columns", value: describeColumns(display.columnOptions), description: describeColumns(display.columnOptions), active: false, onPress: () => go(columnsStep), testID: "filter-row-columns" }), _jsxs(View, { style: [styles.split, styles.viewRow], children: [_jsx(LayoutGrid, { size: 18, color: colors.textMuted, strokeWidth: 2 }), _jsx(Text, { style: [styles.rowLabel, styles.viewLabel], children: "View" }), _jsx(ViewSwitch, { display: display })] })] }))] }) }));
    const screen = facet ? (facet.type === "dateRange" ? (_jsx(ScrollView, { style: styles.scroll, contentContainerStyle: styles.range, ...keyboardScrollProps, children: _jsx(FacetRange, { facet: facet, beside: false }) })) : (_jsx(FacetOptions, { facet: facet, onDone: back }))) : isFirst ? (firstScreen) : (_jsxs(ScrollView, { style: styles.scroll, children: [step === sortStep && sort && _jsx(SortList, { sort: sort, onChosen: back }), step === columnsStep && display && _jsx(ColumnList, { display: display })] }));
    // A long list has "Clear" beside its count.
    const canClear = facet !== undefined &&
        (facet.type === "dateRange" ||
            (facet.type !== "async" && !hasOwnClear(facet))) &&
        (filters.selection[facet.key] ?? []).length > 0 &&
        !isAtDefault(facet, filters.selection);
    return (_jsxs(_Fragment, { children: [_jsx(TrayButton, { label: trayLabel ?? (sort ? "Filters and sort" : "Filters"), activeCount: filters.chips.filter(({ facetKey }) => facets.some(({ key }) => key === facetKey)).length, isOpen: isOpen, onPress: start }), _jsxs(BottomSheet, { id: id, visible: isOpen, onClose: close, title: facet ? `${facet.label} filter` : title, hideHeader: true, scrollable: false, footer: _jsxs(View, { style: styles.footer, children: [_jsx(View, { style: styles.footerButton, children: _jsx(Button, { variant: "outline", onPress: filters.clearAll, disabled: !filters.isActive, testID: "filter-tray-clear", children: "Clear all" }) }), _jsx(View, { style: styles.footerButton, children: _jsx(Button, { onPress: close, testID: "filter-tray-done", children: resultCount === undefined
                                    ? "Done"
                                    : `Show ${resultCount} ${nameRecords(resultCount, noun)}` }) })] }), children: [_jsxs(View, { style: sheetSlot("header", styles.header), children: [!isFirst && (_jsx(IconButton, { ref: backButton, icon: ArrowLeft, "aria-label": "Back", onPress: back, testID: "filter-tray-back" })), _jsx(Heading, { level: 2, variant: "section", numberOfLines: 1, style: sheetSlot("title", [
                                    styles.title,
                                    isFirst && styles.titleAlone,
                                ]), children: title }), canClear && (_jsx(Button, { variant: "ghost", size: "sm", "aria-label": `Clear ${title.toLowerCase()}`, onPress: () => filters.setFacet(facet.key, null), testID: "filter-step-clear", children: "Clear" })), _jsx(IconButton, { icon: X, "aria-label": "Close", onPress: close })] }), _jsx(HeightTransition, { step: step ?? "", shrink: true, children: _jsx(Presence, { visible: true, animateOnMount: hasMoved, from: {
                                opacity: 0,
                                translateX: motion.distance.slide * (isFirst ? -4 : 4),
                            }, style: styles.screen, children: _jsx(FilterBarContext.Provider, { value: bar, children: screen }) }, step ?? "") })] })] }));
};
/** Opens a list or a calendar. A toggle has nothing to open. */
const hasChoices = (facet) => facet.kind !== "toggle";
const describeColumns = (columns) => {
    const shown = columns.filter(({ visible }) => visible).length;
    return shown === columns.length ? "All" : `${shown} of ${columns.length}`;
};
const hasOwnClear = (facet) => facet.selectAll === true ||
    needsSearch({
        searchable: facet.searchable,
        isRemote: false,
        count: facet.options.length,
    });
const TrayButton = ({ label, activeCount, isOpen, onPress, }) => {
    const { slot, trayLabel } = useFilterBarContext();
    const { colors, density } = useTheme();
    const styles = useStyles();
    const { touch } = useResponsive();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const transition = useCssTransition("background-color, border-color");
    const active = activeCount > 0;
    const height = getControlHeight("toolbar", touch, density);
    return (_jsxs(Pressable, { ...interactionProps, role: "button", "aria-label": active ? `${label}, ${activeCount} active` : label, "aria-expanded": isOpen, onPress: onPress, testID: "filter-tray-open", style: slot(["trigger", active && "triggerActive"], [
            styles.button,
            trayLabel !== undefined && styles.buttonWithLabel,
            transition,
            { height, minWidth: height },
            hovered && styles.buttonHovered,
            active && styles.buttonActive,
            focusRing,
        ]), children: [_jsx(ListFilter, { size: 18, color: active ? colors.accentText : colors.text, strokeWidth: 2 }), trayLabel && (_jsx(Text, { variant: "label", numberOfLines: 1, style: slot("triggerLabel", [
                    styles.buttonLabel,
                    { color: active ? colors.accentText : colors.text },
                ]), children: trayLabel })), active && (_jsx(View, { style: slot("badge", styles.badge), children: _jsx(Text, { variant: "caption", tabular: true, style: slot("badgeText", [
                        styles.badgeText,
                        { color: colors.onAccent },
                    ]), children: activeCount }) }))] }));
};
const FacetRow = ({ facet, ref, onPress, }) => {
    const { filters } = useFilterBarContext();
    const { key, label } = facet;
    const chosen = filters.getSelectedOptions(key);
    const range = facet.type === "dateRange"
        ? describeDateRange(filters.getDateRange(key), facet.presets, facet.today)
        : null;
    const summary = facet.type === "dateRange"
        ? range === null
            ? null
            : { text: range, more: 0 }
        : summarizeChoices(chosen);
    return (_jsx(TrayRow, { ref: ref, icon: getFacetIcon(facet), label: label, value: summary?.text ?? "Any", more: summary?.more, description: range ?? describeChoices(chosen), active: summary !== null && !isAtDefault(facet, filters.selection), onPress: onPress, testID: `filter-row-${key}` }));
};
/** A filter that is on or off, changed in place. */
const ToggleRow = ({ facet }) => {
    const { filters, slot } = useFilterBarContext();
    const { colors, density } = useTheme();
    const styles = useStyles();
    const { key, label } = facet;
    const isOn = filters.isToggled(key);
    return (_jsxs(View, { style: slot("facet", [
            styles.row,
            { minHeight: getDensityScale(density).row.touch + 8 },
        ]), children: [_jsx(SlotIcon, { icon: getFacetIcon(facet), size: 18, color: isOn ? colors.accentText : colors.textMuted, style: {} }), _jsx(View, { style: styles.toggle, children: _jsx(Switch, { label: label, value: isOn, onValueChange: (next) => filters.setToggle(key, next), styles: { label: slot("facetTitle", styles.rowLabel) }, testID: `filter-row-${key}` }) })] }));
};
/** One line of the first screen: what it is, what is chosen, and an arrow. */
const TrayRow = ({ icon, label, value, more = 0, description, active, ref, onPress, testID, style, }) => {
    const { slot } = useFilterBarContext();
    const { colors, density } = useTheme();
    const styles = useStyles();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const valueStyle = slot("facetValue", [
        active && styles.valueActive,
        { color: active ? colors.accentText : colors.textMuted },
    ]);
    return (_jsxs(Pressable, { ...interactionProps, ref: ref, role: "button", "aria-label": `${label}: ${description}`, onPress: onPress, testID: testID, style: slot("facet", [
            styles.row,
            { minHeight: getDensityScale(density).row.touch + 8 },
            hovered && styles.rowHovered,
            focusRing,
            style,
        ]), children: [_jsx(SlotIcon, { icon: icon, size: 18, color: active ? colors.accentText : colors.textMuted, style: {} }), _jsx(Text, { style: slot("facetTitle", styles.rowLabel), children: label }), _jsxs(View, { style: styles.rowValue, children: [_jsx(Text, { variant: "label", numberOfLines: 1, style: [valueStyle, styles.fit], children: value }), more > 0 && (_jsx(Text, { variant: "label", tabular: true, style: valueStyle, children: `+${more}` }))] }), _jsx(ChevronRight, { size: 18, color: colors.textSubtle, strokeWidth: 2 })] }));
};
/** One facet's list in the tray. It opens as it slides in. */
const FacetOptions = ({ facet, onDone, }) => {
    const { chipStyles } = useFilterBarContext();
    const { value: _readRow, kind: _kind, type: _type, multiple: _many, pinned: _pinned, defaultValue: _normal, ...rest } = facet;
    const { listProps } = useFilterOptions({
        ...rest,
        ...(facet.type === "async" && { searchable: true }),
        ...useFacetSelection(facet),
        isOpen: true,
        // One choice is the whole task, so it leads back to the other filters.
        onOpenChange: (isOpen) => {
            if (!isOpen)
                onDone();
        },
    });
    const isAsync = facet.type === "async";
    const report = useEffectEvent((isOpen) => {
        if (facet.type !== "async")
            return;
        if (!isOpen)
            facet.onSearchChange?.("");
        facet.onOpenChange?.(isOpen);
    });
    useEffect(() => {
        if (!isAsync)
            return;
        report(true);
        return () => report(false);
    }, [isAsync]);
    return (_jsx(FilterOptionList, { ...listProps, slot: useSlots("SearchableFilter", chipStyles, "Select") }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
    const side = getDensityScale(density).space(spacing.xl);
    return {
        button: {
            alignItems: "center",
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            borderRadius: radii.md,
            borderWidth: borders.width,
            flexDirection: "row",
            gap: 6,
            justifyContent: "center",
            paddingHorizontal: spacing.sm,
        },
        buttonWithLabel: { maxWidth: "50%", paddingHorizontal: spacing.md },
        buttonLabel: { flexShrink: 1, fontWeight: "500" },
        buttonHovered: { borderColor: colors.controlBorder },
        buttonActive: {
            backgroundColor: colors.accentSoft,
            borderColor: colors.accentText,
        },
        badge: {
            alignItems: "center",
            backgroundColor: colors.accent,
            borderRadius: radii.full,
            height: 20,
            justifyContent: "center",
            minWidth: 20,
            paddingHorizontal: 5,
        },
        badgeText: { fontWeight: "700" },
        header: {
            alignItems: "center",
            flexDirection: "row",
            gap: spacing.xs,
            minHeight: 48,
            paddingBottom: spacing.xs,
            // The back arrow, 18px in a 44px button, starts where the boxes do.
            paddingLeft: Math.max(0, side - 13),
            paddingRight: spacing.sm,
        },
        title: { flex: 1 },
        titleAlone: { paddingLeft: Math.min(side, 13) },
        screen: { flexShrink: 1, minHeight: 0 },
        scroll: { flexGrow: 0, flexShrink: 1 },
        rows: { paddingBottom: spacing.sm },
        range: { paddingBottom: spacing.lg, paddingHorizontal: side },
        row: {
            alignItems: "center",
            borderTopColor: colors.border,
            borderTopWidth: borders.width,
            flexDirection: "row",
            gap: spacing.md,
            paddingHorizontal: side,
        },
        toggle: { flex: 1, minWidth: 0 },
        split: {
            alignItems: "center",
            borderTopColor: colors.border,
            borderTopWidth: borders.width,
            flexDirection: "row",
            paddingRight: side,
        },
        splitRow: { borderTopWidth: 0, flex: 1, paddingRight: spacing.sm },
        viewRow: { gap: spacing.md, minHeight: 60, paddingLeft: side },
        viewLabel: { flex: 1 },
        rowHovered: { backgroundColor: colors.surfaceHover },
        rowLabel: { ...textSize(typography.body), fontWeight: "500" },
        rowValue: {
            flex: 1,
            flexDirection: "row",
            gap: spacing.xs,
            justifyContent: "flex-end",
            minWidth: 0,
        },
        valueActive: { fontWeight: "600" },
        fit: { flexShrink: 1 },
        footer: { flexDirection: "row", gap: spacing.sm },
        footerButton: { flex: 1 },
    };
});
