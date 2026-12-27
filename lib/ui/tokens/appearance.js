"use client";
import { z } from "zod";
import { resolveTheme, themePresets } from "./presets.js";
/** `system` follows the phone's or computer's own light or dark setting. */
export const themeAppearances = ["system", "light", "dark"];
export const ThemeAppearanceSchema = z.enum(themeAppearances);
/** The scheme to show. A device that does not say counts as light. */
export const resolveAppearance = (appearance, systemScheme) => {
    if (appearance !== "system")
        return appearance;
    return systemScheme === "dark" ? "dark" : "light";
};
const counterparts = {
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
export const pickThemeForScheme = (preset, alternate, scheme) => {
    const fits = (theme) => (typeof theme === "string" ? themePresets[theme] : theme).scheme === scheme;
    if (fits(preset))
        return preset;
    if (alternate !== undefined && fits(alternate))
        return alternate;
    return typeof preset === "string" ? counterparts[preset] : preset;
};
/** A preset's theme, or a custom one with every recipe value filled in. */
export const toTheme = (theme) => typeof theme === "string" ? themePresets[theme] : resolveTheme(theme);
