"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import ArrowUpDown from "lucide-react-native/icons/arrow-up-down";
import { useRef } from "react";
import { Pressable, ScrollView } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useBreakpoint, useResponsive } from "../platform/useResponsive.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { BottomSheet } from "./BottomSheet.js";
import { Button } from "./Button.js";
import { PopoverPanel } from "./PopoverPanel.js";
import { SortList } from "./tableTools.js";
import { Text } from "./Text.js";
/**
 * Says how cards are sorted, in a few quiet words beside the count. A press opens
 * the filter sheet, which has the choices, or a list of its own without one.
 */
export const SortButton = ({ sort, slot, openTray, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const selectSlot = useSlots("Select", undefined);
    const { isCompact } = useBreakpoint();
    const { touch } = useResponsive();
    const anchor = useRef(null);
    const { isOpen, open, close } = useDisclosure({
        closeOnEscape: false, // The panel's own layer does this.
    });
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const { options, value } = sort;
    const label = options.find(({ key }) => key === value?.key)?.label;
    const sorted = value !== null && label !== undefined;
    const ink = hovered ? colors.text : colors.textMuted;
    const Icon = !sorted
        ? ArrowUpDown
        : value.direction === "asc"
            ? ArrowUp
            : ArrowDown;
    return (_jsxs(_Fragment, { children: [_jsxs(Pressable, { ...interactionProps, ...webProps({ "aria-haspopup": "dialog" }), ref: anchor, role: "button", "aria-label": sorted
                    ? `Sorted by ${label}, ${value.direction === "asc" ? "ascending" : "descending"}. Change the sort`
                    : "Sort", "aria-expanded": isOpen, onPress: () => {
                    if (!(isCompact && openTray()))
                        open();
                }, testID: "record-sort", style: [
                    styles.button,
                    touch && { minHeight: getDensityScale(density).row.touch },
                    focusRing,
                ], children: [_jsx(Text, { variant: "caption", numberOfLines: 1, style: slot("sortText", [styles.text, { color: ink }]), children: sorted ? `Sorted by ${label}` : "Sort" }), _jsx(Icon, { size: 13, color: ink, strokeWidth: 2.25 })] }), isCompact ? (_jsx(BottomSheet, { visible: isOpen, onClose: close, title: "Sort by", scrollable: false, footer: _jsx(Button, { onPress: close, children: "Done" }), children: _jsx(ScrollView, { style: styles.scroll, children: _jsx(SortList, { sort: sort }) }) })) : (_jsx(PopoverPanel, { visible: isOpen, onClose: close, name: "Sort by", anchor: anchor, size: { minWidth: 240, maxHeight: 420 }, slot: (base) => selectSlot("popover", base), testID: "sort-panel", children: _jsx(ScrollView, { style: styles.scroll, children: _jsx(SortList, { sort: sort }) }) }))] }));
};
const useStyles = createThemedStyles(({ radii, spacing }) => ({
    button: {
        alignItems: "center",
        borderRadius: radii.sm,
        flexDirection: "row",
        flexShrink: 1,
        gap: spacing.xs,
        minHeight: 28,
        minWidth: 0,
    },
    text: { flexShrink: 1, fontWeight: "500", letterSpacing: 0 },
    scroll: { flexGrow: 0, flexShrink: 1 },
}));
