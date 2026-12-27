import {
  Platform,
  StyleSheet,
  type StyleProp,
  type TextStyle,
} from "react-native";
import { fontFaceNames, type FontFace } from "../tokens/scales";
import type { ResolvedTheme, ThemeFont } from "../tokens/theme";

export type { FontFace } from "../tokens/scales";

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
} as const;

export type FontFamilies = Readonly<Record<FontFace, string | undefined>>;
type FontTheme = Pick<ResolvedTheme, "fonts" | "headingFont">;
type Weight = TextStyle["fontWeight"];

const toNumber = (weight: Weight): number => {
  if (weight === "bold") return 700;
  const value = Number(weight);
  return Number.isFinite(value) ? value : 400;
};

/** The loaded name closest to a weight. The heavier one wins a tie. */
const nearestName = (
  names: Exclude<ThemeFont, string>,
  weight: Weight,
): string | undefined => {
  const wanted = toNumber(weight);
  const distance = (key: string) => Math.abs(Number(key) - wanted);
  return Object.entries(names)
    .sort(([a], [b]) => distance(a) - distance(b) || Number(b) - Number(a))
    .find(([, name]) => name)?.[1];
};

const platformFace = ({ headingFont }: FontTheme, face: FontFace) => {
  if (face === "mono") return fontFamilies.mono;
  return face === "heading" && headingFont === "serif"
    ? fontFamilies.serif
    : fontFamilies.sans;
};

const fontOf = (
  { fonts, headingFont }: FontTheme,
  face: FontFace,
): ThemeFont | undefined => {
  if (fonts[face]) return fonts[face];
  if (face === "mono" || (face === "heading" && headingFont === "serif"))
    return undefined;
  return fonts.sans;
};

/**
 * A theme's face at one weight. A font with a name per weight gives that exact
 * name with a normal weight, because a second weight would fake a bold.
 */
export const getFontStyle = (
  theme: FontTheme,
  face: FontFace,
  weight: Weight = "400",
): Pick<TextStyle, "fontFamily" | "fontWeight"> => {
  const font = fontOf(theme, face);
  const fallback = platformFace(theme, face);
  if (font === undefined || typeof font === "string")
    return { fontFamily: font ?? fallback, fontWeight: weight };
  const name = nearestName(font, weight);
  if (!name) return { fontFamily: fallback, fontWeight: weight };
  return {
    // Browsers take a list, so text stays readable until the file arrives.
    fontFamily:
      Platform.OS === "web" && fallback ? `${name}, ${fallback}` : name,
    fontWeight: "normal",
  };
};

const isFace = (value: string): value is FontFace =>
  fontFaceNames.some((face) => face === value);

const isLoadedName = ({ fonts }: FontTheme, name: string) =>
  Object.values(fonts).some(
    (font) => typeof font === "object" && Object.values(font).includes(name),
  );

/**
 * Adds the right font to a finished text style. `fontFamily` may be a face, such
 * as "mono", which then follows the style's own weight.
 */
export const applyFont = (
  theme: FontTheme,
  style: StyleProp<TextStyle>,
  face: FontFace,
): StyleProp<TextStyle> => {
  const { fontFamily = face, fontWeight } = StyleSheet.flatten(style) ?? {};
  if (isFace(fontFamily))
    return [style, getFontStyle(theme, fontFamily, fontWeight)];
  // `useTheme().fonts` adds fallbacks after the loaded name.
  return isLoadedName(theme, fontFamily.split(",")[0] ?? "")
    ? [style, { fontWeight: "normal" }]
    : style;
};

/** The face for a piece of text, before its own style has a say. */
export const pickFace = (
  { fonts }: FontTheme,
  face: FontFace,
  tabular: boolean,
): FontFace => (tabular && fonts.numeric ? "numeric" : face);

/** One family name per face, with the platform's own where a theme has none. */
export const resolveFonts = (theme: FontTheme): FontFamilies => {
  const family = (face: FontFace) => getFontStyle(theme, face).fontFamily;
  return {
    sans: family("sans"),
    heading: family("heading"),
    mono: family("mono"),
    numeric: family("numeric"),
  };
};
