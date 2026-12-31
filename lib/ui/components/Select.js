"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import Check from "lucide-react-native/icons/check";
import Search from "lucide-react-native/icons/search";
import { Fragment, useEffect, useEffectEvent, useId, useRef, } from "react";
import { Pressable, ScrollView, TextInput, View, } from "react-native";
import { revealOption, useSelect } from "../hooks/useSelect.js";
import { keyboardScrollProps } from "../keyboard/keyboard.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webProps, noOutline } from "../platform/web.js";
import { applyFont } from "../theme/fonts.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getControlHeight, textSize } from "../tokens/scales.js";
import { Badge } from "./Badge.js";
import { BottomSheet } from "./BottomSheet.js";
import { Chevron } from "./Chevron.js";
import { Field } from "./Field.js";
import { PopoverPanel } from "./PopoverPanel.js";
import { SlotIcon } from "./SlotIcon.js";
import { Text } from "./Text.js";
export const Select = ({ label, helperText, error, required, "aria-label": ariaLabel, options, value, onValueChange, onClose, placeholder = "Select an option", searchable = false, searchPlaceholder = "Search", disabled = false, size = "md", testID, styles: slotStyles, style, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const slot = useSlots("Select", slotStyles);
    const { isWide, touch } = useResponsive();
    const messageId = useId();
    const triggerRef = useRef(null);
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const select = useSelect({
        options,
        value,
        onValueChange: (next) => {
            if (next !== null)
                onValueChange(next);
        },
        onOpenChange: (open) => {
            if (!open)
                onClose?.();
        },
        closeOnEscape: false, // OverlayLayer does this with the focus trap.
    });
    const { isOpen, close, selectedOption: selected } = select;
    const name = ariaLabel ?? label ?? placeholder;
    const list = (_jsx(OptionList, { name: name, select: select, slot: slot, searchable: searchable, searchPlaceholder: searchPlaceholder }));
    return (_jsxs(Field, { label: label, helperText: helperText, error: error, required: required, messageId: messageId, slots: {
            root: slot("root", undefined, style),
            label: slot("label"),
            message: slot("message"),
        }, children: [_jsxs(Pressable, { ...interactionProps, ...select.getTriggerProps(), ...webProps({
                    "aria-activedescendant": undefined, // Focus moves into the list.
                    "aria-describedby": error || helperText ? messageId : undefined,
                }), ref: triggerRef, role: "button", "aria-label": `${name}: ${selected?.label ?? "none selected"}`, disabled: disabled, testID: testID, style: slot([
                    "trigger",
                    isOpen && "triggerOpen",
                    Boolean(error) && "triggerInvalid",
                    disabled && "triggerDisabled",
                ], [
                    styles.trigger,
                    { height: getControlHeight(size, touch, density) },
                    hovered && styles.triggerHovered,
                    isOpen && styles.triggerOpen,
                    Boolean(error) && styles.triggerInvalid,
                    disabled && styles.triggerDisabled,
                    focusRing,
                ]), children: [selected?.leading, _jsx(Text, { variant: "control", numberOfLines: 1, tone: !selected || disabled ? "subtle" : "default", style: slot(["value", !selected && "placeholder", disabled && "valueDisabled"], [
                            styles.triggerText,
                            touch && size === "md" && styles.triggerTextTouch,
                        ]), children: selected?.label ?? placeholder }), _jsx(Chevron, { open: isOpen, size: 16, color: colors.textSubtle, style: slot("chevron") })] }), isWide ? (_jsx(PopoverPanel, { visible: isOpen, onClose: close, name: name, anchor: triggerRef, slot: (base) => slot("popover", base), testID: "select-popover", children: list })) : (_jsx(BottomSheet, { visible: isOpen, onClose: close, title: label ?? name, scrollable: false, children: list }))] }));
};
/** The search field and options inside a picker's popover or sheet. */
export const OptionList = ({ name, select, slot, searchable = false, autoFocusSearch = false, searchPlaceholder = "Search", emptyText, before, after, end, searchAccessory, pinnedCount = 0, renderMark, }) => {
    const { theme, colors, typeScale } = useTheme();
    const { face = "sans", fontSize } = typeScale.control;
    const styles = useStyles();
    const { isWide, touch } = useResponsive();
    const searchRef = useRef(null);
    const listRef = useRef(null);
    const { options, query, highlightedIndex, activeId } = select;
    // Under a finger, a highlight nobody asked for looks like a choice.
    const showHighlight = !touch || query !== "" || select.isNavigating !== false;
    const getOptionProps = (index) => {
        const { onPress, ...props } = select.getOptionProps(index);
        return {
            ...props,
            onPress: () => {
                onPress();
                // A click takes the focus, but the next letter belongs to the search.
                if (isWeb && isWide)
                    searchRef.current?.focus();
            },
        };
    };
    useEffect(() => {
        // Phones keep the keyboard closed until someone chooses to search.
        if (!isWeb || (!isWide && !autoFocusSearch))
            return;
        (searchable ? searchRef.current : listRef.current)?.focus();
    }, [searchable, isWide, autoFocusSearch]);
    // The hook reveals later moves. The list mounts after the first one.
    const revealFirst = useEffectEvent(() => revealOption(activeId));
    useEffect(() => revealFirst(), []);
    return (_jsxs(_Fragment, { children: [searchable && (_jsxs(View, { style: slot("search", [styles.search, touch && styles.searchTouch]), children: [_jsx(Search, { size: 16, color: colors.textSubtle, strokeWidth: 2 }), _jsx(TextInput, { ...select.getSearchProps(), ref: searchRef, "aria-label": `Search ${name.toLowerCase()}`, placeholder: searchPlaceholder, placeholderTextColor: colors.textSubtle, style: applyFont(theme, slot("searchInput", [
                            styles.searchInput,
                            { fontSize: touch ? Math.max(16, fontSize) : fontSize },
                        ]), face) }), searchAccessory] })), before, _jsxs(ScrollView, { style: styles.scroll, contentContainerStyle: slot("list", touch ? styles.listTouch : styles.list), ...keyboardScrollProps, children: [_jsxs(View, { ...select.getListProps(), ref: listRef, "aria-label": name, tabIndex: searchable ? -1 : 0, style: styles.listbox, children: [pinnedCount > 0 && (_jsx(Text, { variant: "caption", tone: "subtle", style: slot("groupLabel", styles.groupLabel), children: "Selected" })), options.map((option, index) => (_jsxs(Fragment, { children: [index === pinnedCount && index > 0 && (_jsx(View, { style: styles.pinnedEnd })), startsGroup(options, index, pinnedCount) && (_jsx(Text, { variant: "caption", tone: "subtle", style: slot("groupLabel", styles.groupLabel), children: option.group })), _jsx(OptionRow, { ...getOptionProps(index), option: option, active: showHighlight && index === highlightedIndex, slot: slot, renderMark: renderMark })] }, option.value))), after] }), options.length === pinnedCount && emptyText !== null && (_jsx(Text, { variant: "label", tone: "subtle", style: styles.noMatches, children: emptyText ?? `No matches for “${query.trim()}”` })), end] })] }));
};
/** Pins come from any group, so their own heading covers them. */
const startsGroup = (options, index, pinnedCount) => {
    const group = options[index]?.group;
    if (!group || index < pinnedCount)
        return false;
    return index === pinnedCount || group !== options[index - 1]?.group;
};
const OptionRow = ({ option, active, slot, renderMark, ...optionProps }) => {
    const { colors, density } = useTheme();
    const { row } = getDensityScale(density);
    const styles = useStyles();
    const { touch } = useResponsive();
    const selected = optionProps["aria-selected"];
    const highlighted = active && isWeb;
    return (_jsxs(Pressable, { ...optionProps, style: slot(["option", selected && "optionSelected", highlighted && "optionActive"], [
            styles.option,
            { minHeight: touch ? row.touch + 8 : row.pointer },
            highlighted && styles.optionActive,
        ]), children: [renderMark?.(selected), option.leading, _jsxs(View, { style: styles.optionText, children: [_jsx(Text, { tone: option.disabled ? "subtle" : "default", style: slot("optionLabel", [
                            styles.optionLabel,
                            selected && styles.optionSelected,
                        ]), children: option.label }), option.description && (_jsx(Text, { variant: "caption", tone: "subtle", style: slot("optionDescription"), children: option.description }))] }), option.meta && _jsx(Badge, { size: "sm", children: option.meta }), option.trailing, !renderMark && (_jsx(View, { style: styles.check, children: selected && (_jsx(SlotIcon, { icon: Check, size: 16, color: colors.accentText, strokeWidth: 2.25, style: slot("check") })) }))] }));
};
const useStyles = createThemedStyles((theme) => {
    const { borders, colors, density, radii, spacing, typography } = theme;
    const { space, pointer } = getDensityScale(density);
    const side = space(spacing.xl);
    return {
        trigger: {
            alignItems: "center",
            alignSelf: "stretch",
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            borderRadius: radii.md,
            borderWidth: borders.width,
            flexDirection: "row",
            gap: spacing.sm,
            paddingHorizontal: space(spacing.md),
        },
        triggerHovered: { borderColor: colors.controlBorder },
        triggerOpen: { borderColor: colors.focusRing },
        triggerInvalid: { borderColor: colors.danger },
        triggerDisabled: {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
        },
        triggerText: { flex: 1 },
        triggerTextTouch: { fontSize: Math.max(16, typography.control.fontSize) },
        search: {
            alignItems: "center",
            borderBottomColor: colors.border,
            borderBottomWidth: borders.width,
            flexDirection: "row",
            gap: spacing.sm,
            height: pointer.md,
            paddingHorizontal: spacing.md,
        },
        searchTouch: { height: 48, paddingHorizontal: side },
        searchInput: {
            alignSelf: "stretch",
            color: colors.text,
            flex: 1,
            minWidth: 0,
            ...noOutline,
            padding: 0,
        },
        scroll: { flexGrow: 0, flexShrink: 1 },
        list: { padding: spacing.xs },
        // Boxes and labels start where the sheet's title and the search icon do.
        listTouch: {
            paddingBottom: spacing.lg,
            paddingHorizontal: Math.max(0, side - spacing.sm),
        },
        listbox: noOutline,
        option: {
            alignItems: "center",
            borderRadius: radii.md,
            flexDirection: "row",
            gap: spacing.sm,
            paddingHorizontal: spacing.sm,
            paddingVertical: 6,
        },
        groupLabel: {
            fontWeight: "600",
            paddingBottom: spacing.xs,
            paddingHorizontal: spacing.sm,
            paddingTop: spacing.sm,
        },
        pinnedEnd: {
            backgroundColor: colors.border,
            height: borders.width,
            marginVertical: spacing.xs,
        },
        optionActive: { backgroundColor: colors.surfaceHover },
        optionText: { flex: 1 },
        optionLabel: textSize(typography.control),
        optionSelected: { fontWeight: "600" },
        check: { alignItems: "center", width: 16 },
        noMatches: {
            fontWeight: "400",
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.lg,
            textAlign: "center",
        },
    };
});
