import { z } from "zod";
import { resolveTheme, themePresets } from "./presets";
import type { Theme, ThemePresetName } from "./theme";

/** `system` follows the phone's or computer's own light or dark setting. */
export const themeAppearances = ["system", "light", "dark"] as const;
export type ThemeAppearance = (typeof themeAppearances)[number];
export const ThemeAppearanceSchema: z.ZodType<ThemeAppearance> =
  z.enum(themeAppearances);

/** The scheme to show. A device that does not say counts as light. */
export const resolveAppearance = (
  appearance: ThemeAppearance,
  systemScheme: string | null | undefined,
): Theme["scheme"] => {
  if (appearance !== "system") return appearance;
  return systemScheme === "dark" ? "dark" : "light";
};

const counterparts: Readonly<Record<ThemePresetName, ThemePresetName>> = {
  executiveLight: "executiveDark",
  executiveDark: "executiveLight",
  warmLight: "warmDark",
  warmDark: "warmLight",
  midnight: "executiveLight",
};

/**
 * The theme for one scheme. A preset knows its own counterpart. A custom theme
 * has none, so it stays as it is unless `alternate` fits.
 */
export const pickThemeForScheme = (
  preset: ThemePresetName | Theme,
  alternate: ThemePresetName | Theme | undefined,
  scheme: Theme["scheme"],
): ThemePresetName | Theme => {
  const fits = (theme: ThemePresetName | Theme) =>
    (typeof theme === "string" ? themePresets[theme] : theme).scheme === scheme;
  if (fits(preset)) return preset;
  if (alternate !== undefined && fits(alternate)) return alternate;
  return typeof preset === "string" ? counterparts[preset] : preset;
};

/** A preset's theme, or a custom one with every recipe value filled in. */
export const toTheme = (theme: ThemePresetName | Theme) =>
  typeof theme === "string" ? themePresets[theme] : resolveTheme(theme);
