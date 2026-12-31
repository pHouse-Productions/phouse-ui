"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import Ellipsis from "lucide-react-native/icons/ellipsis";
import { Fragment, useEffect, useEffectEvent, useId, useRef, useState, } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useBreakpoint, useResponsive } from "../platform/useResponsive.js";
import { isKeyPress, webProps } from "../platform/web.js";
import { splitIconStyle, useSlots, } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { textSize } from "../tokens/scales.js";
import { orderActions } from "./actionModel.js";
import { BottomSheet } from "./BottomSheet.js";
import { Button } from "./Button.js";
import { IconButton } from "./IconButton.js";
import { PopoverPanel } from "./PopoverPanel.js";
import { SlotIcon } from "./SlotIcon.js";
import { Text } from "./Text.js";
/**
 * A button with a list of actions. The list is a popover on wide screens and a
 * bottom sheet on phones. Destructive actions always come last.
 */
export const ActionMenu = ({ actions, "aria-label": ariaLabel = "More actions", label, icon, variant = label === undefined ? "ghost" : "outline", size = "md", disabled = false, testID, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("ActionMenu", slotStyles);
    // Every floating list in a theme shares one frame.
    const selectSlot = useSlots("Select", undefined);
    const { isCompact } = useBreakpoint();
    const anchor = useRef(null);
    const [openedFrom, setOpenedFrom] = useState("first");
    const { isOpen, open, close, toggle, getTriggerProps } = useDisclosure({
        closeOnEscape: false, // The menu's own layer does this.
    });
    if (actions.length === 0)
        return null;
    const trigger = {
        ...getTriggerProps(),
        onPress: () => {
            setOpenedFrom("first");
            toggle();
        },
        "aria-haspopup": "menu",
        "aria-label": label === undefined ? ariaLabel : label,
        variant,
        size,
        disabled,
        testID,
        ref: anchor,
        style: slot("root", undefined, style),
    };
    const menu = (_jsx(MenuList, { name: ariaLabel, actions: orderActions(actions), openedFrom: openedFrom, slot: slot, onClose: close }));
    return (_jsxs(_Fragment, { children: [_jsx(View, { ...webProps({
                    onKeyDown: (event) => {
                        const { key } = event;
                        if (isOpen || disabled)
                            return;
                        if (key !== "ArrowDown" && key !== "ArrowUp")
                            return;
                        event.preventDefault();
                        setOpenedFrom(key === "ArrowDown" ? "first" : "last");
                        open();
                    },
                }), children: label === undefined ? (_jsx(IconButton, { ...trigger, icon: icon ?? Ellipsis })) : (_jsx(Button, { ...trigger, leftIcon: icon, children: label })) }), isCompact ? (_jsx(BottomSheet, { visible: isOpen, onClose: close, title: ariaLabel, children: menu })) : (_jsx(PopoverPanel, { visible: isOpen, onClose: close, name: ariaLabel, anchor: anchor, align: "end", slot: (base) => slot("popover", selectSlot("popover", base)), testID: "action-menu", children: _jsx(ScrollView, { style: styles.scroll, contentContainerStyle: styles.popoverList, children: menu }) }))] }));
};
const MenuList = ({ name, actions, openedFrom, slot, onClose, }) => {
    const styles = useStyles();
    const { isCompact } = useBreakpoint();
    const items = useRef(new Map());
    const enabled = actions.filter(({ disabled }) => !disabled);
    const focusAt = (index) => {
        const target = enabled.at(index);
        if (target)
            items.current.get(target.id)?.focus();
    };
    const focusFirst = useEffectEvent(() => {
        // A sheet on a phone opens without a highlighted item.
        if (!isCompact)
            focusAt(openedFrom === "first" ? 0 : -1);
    });
    useEffect(() => focusFirst(), []);
    const run = (action) => {
        if (action.disabled)
            return;
        // Close first, so a dialog the action opens keeps the focus.
        onClose();
        action.onPress();
    };
    const handleKey = (event, action) => {
        const index = enabled.indexOf(action);
        const count = enabled.length;
        const target = {
            ArrowDown: (index + 1) % count,
            ArrowUp: (index - 1 + count) % count,
            Home: 0,
            End: count - 1,
        }[event.key];
        const isChoice = event.key === "Enter" || event.key === " ";
        if (target === undefined && !isChoice)
            return;
        event.preventDefault();
        if (target !== undefined)
            focusAt(target);
        // A key held down since the menu opened must not choose anything.
        else if (!event.repeat)
            run(action);
    };
    return (_jsx(View, { role: "menu", "aria-label": name, children: actions.map((action, index) => (_jsxs(Fragment, { children: [action.destructive &&
                    index > 0 &&
                    !actions[index - 1]?.destructive && (_jsx(View, { role: "separator", style: slot("separator", styles.separator) })), _jsx(MenuItem, { ref: (node) => {
                        if (node)
                            items.current.set(action.id, node);
                        else
                            items.current.delete(action.id);
                    }, action: action, slot: slot, onRun: () => run(action), onKeyDown: (event) => handleKey(event, action) })] }, action.id))) }));
};
const MenuItem = ({ action: { label, "aria-label": ariaLabel = label, icon, destructive = false, disabled, description, shortcut, testID, }, slot, onRun, onKeyDown, ref, }) => {
    const { colors, density } = useTheme();
    const descriptionId = useId();
    const styles = useStyles();
    const { touch } = useResponsive();
    const { row } = getDensityScale(density);
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const active = hovered || focusVisible;
    const color = disabled
        ? colors.textSubtle
        : destructive
            ? colors.dangerText
            : colors.text;
    const labelStyle = slot(["itemLabel", destructive && "itemLabelDestructive"], [styles.itemLabel, { color }]);
    return (_jsxs(Pressable, { ...interactionProps, ...webProps({
            onKeyDown,
            "aria-describedby": description ? descriptionId : undefined,
        }), ref: ref, role: "menuitem", "aria-label": ariaLabel, accessibilityHint: description, disabled: disabled, testID: testID, tabIndex: -1, onPress: (event) => {
            // On the web, key down has already done the work.
            if (!isKeyPress(event))
                onRun();
        }, style: slot(["item", destructive && "itemDestructive", active && "itemActive"], [
            styles.item,
            { minHeight: touch ? row.touch : row.pointer },
            active && styles.itemActive,
            focusRing,
        ]), children: [icon && (_jsx(SlotIcon, { icon: icon, size: 16, color: color, style: slot("itemIcon", {
                    color: splitIconStyle(labelStyle, color).color,
                }) })), _jsxs(View, { style: styles.itemText, children: [_jsx(Text, { style: labelStyle, children: label }), Boolean(description) && (_jsx(Text, { id: descriptionId, variant: "caption", tone: "subtle", style: slot("itemDescription"), children: description }))] }), shortcut && (_jsx(Text, { variant: "caption", tone: "subtle", style: slot("itemShortcut"), children: shortcut }))] }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing, typography }) => ({
    scroll: { flexGrow: 0, flexShrink: 1 },
    popoverList: { padding: spacing.xs },
    item: {
        alignItems: "center",
        borderRadius: radii.md,
        flexDirection: "row",
        gap: spacing.md,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
    },
    itemActive: { backgroundColor: colors.surfaceHover },
    itemText: { flex: 1, minWidth: 0 },
    itemLabel: textSize(typography.control),
    separator: {
        backgroundColor: colors.border,
        height: borders.width,
        marginVertical: spacing.xs,
    },
}));
