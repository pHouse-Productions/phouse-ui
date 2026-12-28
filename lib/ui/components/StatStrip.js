"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useCssTransition } from "../platform/useMotion.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getLinkProps } from "./linkProps.js";
import { useOwnWidth } from "./ResponsiveGrid.js";
import { Text } from "./Text.js";
const toTextTone = (tone) => !tone || tone === "neutral" ? "default" : tone;
/** Compact responsive figure strip split by hairlines instead of separate cards. */
export const StatStrip = ({ items, variant = "surface", "aria-label": ariaLabel, testID, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("StatStrip", slotStyles);
    const { width, onLayout } = useOwnWidth();
    if (items.length === 0)
        return null;
    const isNarrow = width < 560;
    const columns = items.length <= 1 || width < 320
        ? 1
        : isNarrow
            ? 2
            : Math.min(items.length, 4);
    return (_jsx(View, { role: "list", "aria-label": ariaLabel, onLayout: onLayout, testID: testID, style: slot("root", [styles.root, styles[variant]], style), children: items.map((item, i) => (_jsx(Stat, { item: item, slot: slot, isNarrow: isNarrow, width: `${100 / columns}%`, divider: [
                i % columns !== 0 && styles.divL,
                i >= columns && styles.divT,
            ] }, `${i}-${item.label}`))) }));
};
const Stat = ({ item, slot, isNarrow, width, divider, }) => {
    const styles = useStyles();
    const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const transition = useCssTransition("background-color", "fast");
    const { label, value, tone, hint, testID } = item;
    const link = getLinkProps(item);
    const words = (_jsxs(_Fragment, { children: [_jsx(Text, { variant: "caption", tone: "muted", numberOfLines: 1, style: slot("label", styles.label), children: label }), _jsx(Text, { variant: isNarrow ? "section" : "title", tone: toTextTone(tone), tabular: true, numberOfLines: 1, style: slot("value"), children: value }), hint && (_jsx(Text, { variant: "caption", tone: "subtle", tabular: true, numberOfLines: 1, style: slot("hint"), children: hint }))] }));
    if (!link)
        return (_jsx(View, { role: "listitem", testID: testID, style: slot("item", [styles.item, { width }, divider]), children: words }));
    return (_jsx(View, { role: "listitem", style: { width }, children: _jsx(Pressable, { ...interactionProps, ...link, "aria-label": [label, value, hint]
                .filter((part) => part !== undefined && part !== "")
                .join(", "), testID: testID, style: slot(["item", hovered && "itemHovered", pressed && "itemPressed"], [
                styles.item,
                styles.itemFill,
                divider,
                transition,
                hovered && styles.itemHovered,
                pressed && styles.itemPressed,
                focusRing,
            ]), children: words }) }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => {
    const { space } = getDensityScale(density);
    return {
        root: {
            alignSelf: "stretch",
            borderRadius: radii.lg,
            flexDirection: "row",
            flexWrap: "wrap",
            overflow: "hidden",
        },
        surface: {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: borders.width,
        },
        subtle: {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
            borderWidth: borders.width,
        },
        flat: { backgroundColor: "transparent" },
        item: {
            gap: spacing.xxs,
            minWidth: 0,
            paddingHorizontal: space(spacing.lg),
            paddingVertical: space(spacing.md),
        },
        // As tall as the figures beside it, so its whole cell takes the press.
        itemFill: { flexGrow: 1 },
        itemHovered: { backgroundColor: colors.surfaceHover },
        itemPressed: { backgroundColor: colors.surfaceHover, opacity: 0.8 },
        divL: { borderLeftColor: colors.border, borderLeftWidth: borders.width },
        divT: { borderTopColor: colors.border, borderTopWidth: borders.width },
        label: { fontWeight: "500" },
    };
});
