"use client";
import { StyleSheet, } from "react-native";
import { layerStyle } from "../tokens/layerStyle.js";
import { useThemeContext } from "./ThemeContext.js";
/**
 * One part's styles, weakest first: base, theme, the `styles` prop, then the
 * root-only `style` prop.
 *
 * A part in a variant or state has several slots, plainest first, such as
 * `["root", "primary"]`. Each layer applies all of them before the next layer
 * starts, so `styles.root` still beats a theme's `primary`.
 *
 * React Native lets `paddingLeft` beat a later `padding`. Here the later layer
 * always wins, so a shorthand clears the narrower values under it.
 */
export const resolveSlotStyles = (slot, layers) => {
    const slots = (Array.isArray(slot) ? slot : [slot]).filter((name) => name !== false);
    return [
        ...slots.map((name) => layers.theme?.[name]),
        ...slots.map((name) => layers.styles?.[name]),
        layers.style,
    ].reduce(layerStyle, layers.base);
};
/**
 * Binds a component's theme and prop overrides to its slots.
 *
 * `inherits` names a component this one should look like. Slots they share start
 * from the theme's styles for it, so a theme with underlined selects also
 * underlines date fields.
 */
export const useSlots = (component, styles, inherits) => {
    const { theme } = useThemeContext();
    const fromTheme = theme.components?.[component];
    // Slots with the same name hold the same kind of style in every component.
    const inherited = (inherits && theme.components?.[inherits]);
    return (slot, base, style) => resolveSlotStyles(slot, {
        base: resolveSlotStyles(slot, { base, theme: inherited }),
        theme: fromTheme,
        styles,
        style,
    });
};
/** Splits an icon slot into its frame style and the icon's color. */
export const splitIconStyle = (style, fallback) => {
    const { color = fallback, ...frame } = StyleSheet.flatten(style) ?? {};
    return { frame, color };
};
