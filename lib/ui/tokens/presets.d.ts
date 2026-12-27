import type { ResolvedTheme, Theme, ThemePresetName } from "./theme.js";
export declare const themePresets: Readonly<Record<ThemePresetName, ResolvedTheme>>;
export declare const defaultThemePreset: ThemePresetName;
/** Fills in recipe values for a theme written by hand before they existed. */
export declare const resolveTheme: (theme: Theme) => ResolvedTheme;
