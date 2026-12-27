"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Children, createContext, Fragment, isValidElement, } from "react";
import { StyleSheet, View } from "react-native";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { Heading, Text } from "./Text.js";
/** Side padding of the rows. Null outside a group. */
export const SettingsInsetContext = createContext(null);
const toNumber = (value) => typeof value === "number" ? value : 0;
/** Related settings in one frame, which looks like the theme's cards. */
export const SettingsGroup = ({ children, title, description, footer, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("SettingsGroup", slotStyles);
    const cardSlot = useSlots("Card", undefined);
    const surface = slot("surface", cardSlot(["root", "default"], styles.surface));
    const frame = StyleSheet.flatten(surface) ?? {};
    // A theme whose cards have no sides lines its rows up with the page.
    const content = StyleSheet.flatten(cardSlot("content", styles.content)) ?? {};
    const inset = toNumber(content.paddingHorizontal ?? content.padding);
    const rows = Children.toArray(children);
    return (_jsxs(View, { role: "group", "aria-label": title, style: slot("root", styles.root, style), children: [(title || description) && (_jsxs(View, { style: styles.heading, children: [title && (_jsx(Heading, { level: 3, style: slot("title"), children: title })), description && (_jsx(Text, { variant: "label", tone: "muted", style: slot("description", styles.quiet), children: description }))] })), _jsx(View, { style: surface, children: _jsx(View, { style: {
                        borderRadius: Math.max(0, toNumber(frame.borderRadius) - toNumber(frame.borderWidth)),
                        overflow: "hidden",
                    }, children: _jsx(SettingsInsetContext.Provider, { value: inset, children: rows.map((row, index) => (_jsxs(Fragment, { children: [index > 0 && (_jsx(View, { style: slot("divider", [
                                        styles.divider,
                                        { marginHorizontal: inset },
                                    ]) })), row] }, isValidElement(row) ? row.key : index))) }) }) }), footer && (_jsx(Text, { variant: "label", tone: "subtle", style: slot("footer", styles.quiet), children: footer }))] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => ({
    root: { alignSelf: "stretch", gap: spacing.sm },
    heading: { gap: spacing.xxs },
    quiet: { fontWeight: "400" },
    surface: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderRadius: radii.lg,
        borderWidth: borders.width,
    },
    content: { paddingHorizontal: getDensityScale(density).space(spacing.lg) },
    divider: { backgroundColor: colors.border, height: borders.width },
}));
