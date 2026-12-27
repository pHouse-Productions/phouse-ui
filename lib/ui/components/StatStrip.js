"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { View } from "react-native";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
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
    return (_jsx(View, { role: "list", "aria-label": ariaLabel, onLayout: onLayout, testID: testID, style: slot("root", [styles.root, styles[variant]], style), children: items.map((item, i) => (_jsxs(View, { role: "listitem", testID: item.testID, style: slot("item", [
                styles.item,
                { width: `${100 / columns}%` },
                i % columns !== 0 && styles.divL,
                i >= columns && styles.divT,
            ]), children: [_jsx(Text, { variant: "caption", tone: "muted", numberOfLines: 1, style: slot("label", styles.label), children: item.label }), _jsx(Text, { variant: isNarrow ? "section" : "title", tone: toTextTone(item.tone), tabular: true, numberOfLines: 1, style: slot("value"), children: item.value }), item.hint && (_jsx(Text, { variant: "caption", tone: "subtle", tabular: true, numberOfLines: 1, style: slot("hint"), children: item.hint }))] }, `${i}-${item.label}`))) }));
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
        divL: { borderLeftColor: colors.border, borderLeftWidth: borders.width },
        divT: { borderTopColor: colors.border, borderTopWidth: borders.width },
        label: { fontWeight: "500" },
    };
});
