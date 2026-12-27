import { z } from "zod";
import type { ThemeComponentStyles } from "./componentSlots";
import type { Density } from "./density";
import type { ThemeMotion } from "./motion";
import type {
  FontFace,
  FontWeight,
  ThemeRadii,
  ThemeSpacing,
  ThemeTypography,
} from "./scales";
import type { ThemeShadows } from "./shadows";

/** Every color a component may use. Presets must define all of them. */
export const colorTokenNames = [
  "canvas",
  "surface",
  "surfaceRaised",
  "surfaceSubtle",
  "surfaceHover",
  "surfacePressed",
  "border",
  "borderStrong",
  "controlBorder",
  "text",
  "textMuted",
  "textSubtle",
  "textInverse",
  "accent",
  "accentHover",
  "accentPressed",
  "onAccent",
  "accentSoft",
  "accentText",
  "focusRing",
  "success",
  "successText",
  "successSoft",
  "warning",
  "warningText",
  "warningSoft",
  "danger",
  "dangerHover",
  "dangerPressed",
  "onDanger",
  "dangerText",
  "dangerSoft",
  "overlay",
] as const;
export type ColorToken = (typeof colorTokenNames)[number];
export type ThemeColors = Readonly<Record<ColorToken, string>>;

export const themePresetNames = [
  "executiveLight",
  "executiveDark",
  "warmLight",
  "warmDark",
  "midnight",
] as const;
export type ThemePresetName = (typeof themePresetNames)[number];
// Zod 3 and Zod 4 name the enum type differently, but share this one.
export const ThemePresetNameSchema: z.ZodType<ThemePresetName> =
  z.enum(themePresetNames);

/**
 * One family name, or the loaded name for each weight. Phones cannot pick a
 * weight inside a loaded family, so give custom fonts one name per weight.
 */
export type ThemeFont = string | Readonly<Partial<Record<FontWeight, string>>>;

/**
 * Fonts by face. A missing `sans` or `mono` uses the platform's own, `heading`
 * follows `headingFont`, and `numeric` follows the text around it.
 */
export type ThemeFonts = Readonly<Partial<Record<FontFace, ThemeFont>>>;

/** Parts of the app frame that can have their own colors. */
export const themeRegionNames = ["menu", "topBar"] as const;
export type ThemeRegionName = (typeof themeRegionNames)[number];
export type ThemeRegionColors = Readonly<{
  scheme: "light" | "dark";
  colors: ThemeColors;
}>;
export type ThemeRegions = Readonly<
  Partial<Record<ThemeRegionName, ThemeRegionColors>>
>;

export type ThemeBorders = Readonly<{
  /** Hairlines, frames and dividers. */
  width: number;
  /** Marks that must stand out, such as the selected tab. */
  strongWidth: number;
}>;

/** How a theme shapes components, beyond its colors and scales. */
type ThemeRecipe = Readonly<{
  fonts: ThemeFonts;
  density: Density;
  borders: ThemeBorders;
  shadows: ThemeShadows;
  motion: ThemeMotion;
}>;

export type Theme = Readonly<{
  /** A preset name, or any name a custom theme picks. */
  name: string;
  label: string;
  description: string;
  scheme: "light" | "dark";
  /** Editorial presets set headings in a serif face. */
  headingFont: "sans" | "serif";
  colors: ThemeColors;
  radii: ThemeRadii;
  spacing: ThemeSpacing;
  typography: ThemeTypography;
  /** The CSS form of `shadows.sm` and `shadows.lg`. Prefer `shadows`. */
  elevation: Readonly<{ raised: string; overlay: string }>;
  /** Slot styles for every instance of a component. */
  components?: ThemeComponentStyles;
  /** Colors for the side menu or the top bar, such as a dark menu. */
  regions?: ThemeRegions;
}> &
  Partial<ThemeRecipe>;

/** A theme with every recipe value filled in. Components read this one. */
export type ResolvedTheme = Theme & ThemeRecipe;

/** Semantic tones shared by Badge, Banner and Toast. */
export type StatusTone =
  "neutral" | "accent" | "success" | "warning" | "danger";

export type ToneColors = Readonly<{
  solid: string;
  text: string;
  soft: string;
}>;

export const getToneColors = (
  colors: ThemeColors,
  tone: StatusTone,
): ToneColors => {
  switch (tone) {
    case "accent":
      return {
        solid: colors.accent,
        text: colors.accentText,
        soft: colors.accentSoft,
      };
    case "success":
      return {
        solid: colors.success,
        text: colors.successText,
        soft: colors.successSoft,
      };
    case "warning":
      return {
        solid: colors.warning,
        text: colors.warningText,
        soft: colors.warningSoft,
      };
    case "danger":
      return {
        solid: colors.danger,
        text: colors.dangerText,
        soft: colors.dangerSoft,
      };
    case "neutral":
      return {
        solid: colors.textSubtle,
        text: colors.textMuted,
        soft: colors.surfaceSubtle,
      };
  }
};
