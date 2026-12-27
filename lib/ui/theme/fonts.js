"use client";
import { Platform, StyleSheet, } from "react-native";
import { fontFaceNames } from "../tokens/scales.js";
/** The platform's own faces, for themes that name none. */
export const fontFamilies = {
    sans: Platform.select({
        web: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        default: undefined,
    }),
    serif: Platform.select({
        web: 'Charter, "Iowan Old Style", Georgia, "Noto Serif", serif',
        ios: "Georgia",
        default: "serif",
    }),
    mono: Platform.select({
        web: 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
        ios: "Menlo",
        default: "monospace",
    }),
};
const toNumber = (weight) => {
    if (weight === "bold")
        return 700;
    const value = Number(weight);
    return Number.isFinite(value) ? value : 400;
};
/** The loaded name closest to a weight. The heavier one wins a tie. */
const nearestName = (names, weight) => {
    const wanted = toNumber(weight);
    const distance = (key) => Math.abs(Number(key) - wanted);
    return Object.entries(names)
        .sort(([a], [b]) => distance(a) - distance(b) || Number(b) - Number(a))
        .find(([, name]) => name)?.[1];
};
const platformFace = ({ headingFont }, face) => {
    if (face === "mono")
        return fontFamilies.mono;
    return face === "heading" && headingFont === "serif"
        ? fontFamilies.serif
        : fontFamilies.sans;
};
const fontOf = ({ fonts, headingFont }, face) => {
    if (fonts[face])
        return fonts[face];
    if (face === "mono" || (face === "heading" && headingFont === "serif"))
        return undefined;
    return fonts.sans;
};
/**
 * A theme's face at one weight. A font with a name per weight gives that exact
 * name with a normal weight, because a second weight would fake a bold.
 */
export const getFontStyle = (theme, face, weight = "400") => {
    const font = fontOf(theme, face);
    const fallback = platformFace(theme, face);
    if (font === undefined || typeof font === "string")
        return { fontFamily: font ?? fallback, fontWeight: weight };
    const name = nearestName(font, weight);
    if (!name)
        return { fontFamily: fallback, fontWeight: weight };
    return {
        // Browsers take a list, so text stays readable until the file arrives.
        fontFamily: Platform.OS === "web" && fallback ? `${name}, ${fallback}` : name,
        fontWeight: "normal",
    };
};
const isFace = (value) => fontFaceNames.some((face) => face === value);
const isLoadedName = ({ fonts }, name) => Object.values(fonts).some((font) => typeof font === "object" && Object.values(font).includes(name));
/**
 * Adds the right font to a finished text style. `fontFamily` may be a face, such
 * as "mono", which then follows the style's own weight.
 */
export const applyFont = (theme, style, face) => {
    const { fontFamily = face, fontWeight } = StyleSheet.flatten(style) ?? {};
    if (isFace(fontFamily))
        return [style, getFontStyle(theme, fontFamily, fontWeight)];
    // `useTheme().fonts` adds fallbacks after the loaded name.
    return isLoadedName(theme, fontFamily.split(",")[0] ?? "")
        ? [style, { fontWeight: "normal" }]
        : style;
};
/** The face for a piece of text, before its own style has a say. */
export const pickFace = ({ fonts }, face, tabular) => (tabular && fonts.numeric ? "numeric" : face);
/** One family name per face, with the platform's own where a theme has none. */
export const resolveFonts = (theme) => {
    const family = (face) => getFontStyle(theme, face).fontFamily;
    return {
        sans: family("sans"),
        heading: family("heading"),
        mono: family("mono"),
        numeric: family("numeric"),
    };
};
