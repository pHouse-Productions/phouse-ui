"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Children, createContext, isValidElement, useContext, useId, } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useControllableState } from "../platform/useControllableState.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useCssTransition } from "../platform/useMotion.js";
import { useResponsive } from "../platform/useResponsive.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { textSize } from "../tokens/scales.js";
import { Chevron } from "./Chevron.js";
import { Collapsible } from "./Collapsible.js";
import { SlotIcon } from "./SlotIcon.js";
import { Text } from "./Text.js";
const AccordionContext = createContext(null);
const toNumber = (value) => typeof value === "number" ? value : 0;
/** Sections that open and close under their headers, in one frame. */
export const Accordion = ({ children, multiple = false, value, defaultValue = [], onValueChange, headingLevel = 3, testID, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("Accordion", slotStyles);
    const cardSlot = useSlots("Card", undefined);
    const [openValues, setOpenValues] = useControllableState(value, defaultValue, onValueChange);
    const root = slot("root", cardSlot(["root", "default"], styles.root), style);
    const frame = StyleSheet.flatten(root) ?? {};
    const card = StyleSheet.flatten(cardSlot("content", styles.cardContent)) ?? {};
    const toggle = (item) => {
        const others = openValues.filter((open) => open !== item);
        if (others.length < openValues.length)
            setOpenValues(others);
        else
            setOpenValues(multiple ? [...openValues, item] : [item]);
    };
    return (_jsx(AccordionContext.Provider, { value: {
            openValues,
            toggle,
            slot,
            inset: toNumber(card.paddingHorizontal ?? card.padding),
            headingLevel,
        }, children: _jsx(View, { style: root, testID: testID, children: _jsx(View, { style: {
                    borderRadius: Math.max(0, toNumber(frame.borderRadius) - toNumber(frame.borderWidth)),
                    overflow: "hidden",
                }, children: Children.toArray(children).map((child, index) => (_jsx(FirstItemContext.Provider, { value: index === 0, children: child }, isValidElement(child) ? child.key : index))) }) }) }));
};
/** The first item has no line above it. */
const FirstItemContext = createContext(true);
export const AccordionItem = ({ value, title, subtitle, icon, accessory, children, disabled = false, unmountOnCollapse, testID, }) => {
    const accordion = useContext(AccordionContext);
    if (!accordion)
        throw new Error("AccordionItem must render inside <Accordion>.");
    const { openValues, toggle, slot, inset, headingLevel } = accordion;
    const isFirst = useContext(FirstItemContext);
    const { colors, density } = useTheme();
    const styles = useStyles();
    const { touch } = useResponsive();
    const { row } = getDensityScale(density);
    const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const transition = useCssTransition("background-color", "fast");
    const contentId = useId();
    const open = openValues.includes(value);
    const ink = disabled ? colors.textSubtle : colors.text;
    const titleStyle = slot(["title", open && "titleOpen"], [styles.title, { color: ink }]);
    const quietInk = disabled ? colors.textSubtle : colors.textMuted;
    const edge = { paddingHorizontal: inset };
    return (_jsxs(View, { style: slot(["item", open && "itemOpen"], [styles.item, isFirst && styles.itemFirst]), children: [_jsx(View, { role: "heading", ...webProps({ "aria-level": headingLevel }), children: _jsxs(Pressable, { ...interactionProps, ...webProps({ "aria-controls": contentId }), role: "button", "aria-label": title, "aria-expanded": open, accessibilityHint: subtitle, disabled: disabled, onPress: () => toggle(value), testID: testID, style: slot([
                        "header",
                        hovered && !disabled && "headerHovered",
                        pressed && !disabled && "headerPressed",
                    ], [
                        styles.header,
                        edge,
                        { minHeight: (touch ? row.touch : row.pointer) + 8 },
                        transition,
                        hovered && !disabled && styles.headerHovered,
                        pressed && !disabled && styles.headerPressed,
                        focusRing,
                    ]), children: [icon && (_jsx(SlotIcon, { icon: icon, size: 18, color: quietInk, style: slot("icon") })), _jsxs(View, { style: styles.words, children: [_jsx(Text, { style: titleStyle, children: title }), subtitle && (_jsx(Text, { variant: "label", tone: disabled ? "subtle" : "muted", style: slot("subtitle", styles.subtitle), children: subtitle }))] }), accessory, _jsx(Chevron, { open: open, size: 16, color: quietInk, style: slot("chevron") })] }) }), _jsx(Collapsible, { open: open, slide: true, unmountOnCollapse: unmountOnCollapse, id: contentId, testID: testID && `${testID}-content`, children: _jsx(View, { role: "region", "aria-label": title, style: slot("content", [styles.content, edge]), children: children }) })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
    const { space } = getDensityScale(density);
    return {
        root: {
            alignSelf: "stretch",
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radii.lg,
            borderWidth: borders.width,
        },
        cardContent: { paddingHorizontal: space(spacing.lg) },
        item: { borderTopColor: colors.border, borderTopWidth: borders.width },
        itemFirst: { borderTopWidth: 0 },
        header: {
            alignItems: "center",
            flexDirection: "row",
            gap: spacing.md,
            paddingVertical: space(spacing.md),
        },
        headerHovered: { backgroundColor: colors.surfaceHover },
        headerPressed: { backgroundColor: colors.surfacePressed },
        words: { flex: 1, gap: spacing.xxs, minWidth: 0 },
        title: { fontWeight: "600", ...textSize(typography.control) },
        subtitle: { fontWeight: "400" },
        content: { paddingBottom: space(spacing.lg), paddingTop: spacing.xs },
    };
});
