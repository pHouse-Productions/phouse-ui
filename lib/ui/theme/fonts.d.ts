import { type StyleProp, type TextStyle } from "react-native";
import { type FontFace } from "../tokens/scales.js";
import type { ResolvedTheme } from "../tokens/theme.js";
export type { FontFace } from "../tokens/scales.js";
/** The platform's own faces, for themes that name none. */
export declare const fontFamilies: {
    readonly sans: string | undefined;
    readonly serif: string;
    readonly mono: string;
};
export type FontFamilies = Readonly<Record<FontFace, string | undefined>>;
type FontTheme = Pick<ResolvedTheme, "fonts" | "headingFont">;
type Weight = TextStyle["fontWeight"];
/**
 * A theme's face at one weight. A font with a name per weight gives that exact
 * name with a normal weight, because a second weight would fake a bold.
 */
export declare const getFontStyle: (theme: FontTheme, face: FontFace, weight?: Weight) => Pick<TextStyle, "fontFamily" | "fontWeight">;
/**
 * Adds the right font to a finished text style. `fontFamily` may be a face, such
 * as "mono", which then follows the style's own weight.
 */
export declare const applyFont: (theme: FontTheme, style: StyleProp<TextStyle>, face: FontFace) => StyleProp<TextStyle>;
/** The face for a piece of text, before its own style has a say. */
export declare const pickFace: ({ fonts }: FontTheme, face: FontFace, tabular: boolean) => FontFace;
/** One family name per face, with the platform's own where a theme has none. */
export declare const resolveFonts: (theme: FontTheme) => FontFamilies;
