"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useContext } from "react";
import { View } from "react-native";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { Heading, Text } from "./Text.js";
const paddingSteps = { sm: "md", md: "lg", lg: "xl" };
/** What a card shares with the header, content and footer inside it. */
const CardContext = createContext({ padding: "md" });
const useCard = () => {
    const { density, spacing } = useTheme();
    const { padding, styles } = useContext(CardContext);
    const { space } = getDensityScale(density);
    return {
        padding: padding === "none" ? 0 : space(spacing[paddingSteps[padding]]),
        slot: useSlots("Card", styles),
    };
};
export const Card = ({ children, variant = "default", padding = "md", styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("Card", slotStyles);
    return (_jsx(CardContext.Provider, { value: { padding, styles: slotStyles }, children: _jsx(View, { style: slot(["root", variant], [styles.card, styles[variant]], style), children: children }) }));
};
export const CardHeader = ({ title, subtitle, action, style, }) => {
    const styles = useStyles();
    const { padding, slot } = useCard();
    return (_jsxs(View, { style: slot("header", [styles.header, { paddingHorizontal: padding, paddingTop: padding }], style), children: [_jsxs(View, { style: styles.headerText, children: [_jsx(Heading, { level: 3, style: slot("title"), children: title }), subtitle && (_jsx(Text, { variant: "label", tone: "muted", style: slot("subtitle", styles.subtitle), children: subtitle }))] }), action] }));
};
export const CardContent = ({ children, style }) => {
    const { padding, slot } = useCard();
    return _jsx(View, { style: slot("content", { padding }, style), children: children });
};
export const CardFooter = ({ children, style }) => {
    const styles = useStyles();
    const { padding, slot } = useCard();
    return (_jsx(View, { style: slot("footer", [styles.footer, { paddingHorizontal: padding }], style), children: children }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => ({
    card: { borderRadius: radii.lg, borderWidth: borders.width },
    default: { backgroundColor: colors.surface, borderColor: colors.border },
    subtle: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.surfaceSubtle,
    },
    flat: {
        backgroundColor: "transparent",
        borderColor: "transparent",
        borderWidth: 0,
    },
    header: { alignItems: "center", flexDirection: "row", gap: spacing.md },
    headerText: { flex: 1, gap: spacing.xxs },
    subtitle: { fontWeight: "400" },
    footer: {
        paddingVertical: getDensityScale(density).space(spacing.md),
        alignItems: "center",
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexDirection: "row",
        gap: spacing.sm,
        justifyContent: "flex-end",
    },
}));
