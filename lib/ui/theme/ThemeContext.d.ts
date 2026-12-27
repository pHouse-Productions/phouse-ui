import type { ThemeAppearance } from "../tokens/appearance.js";
import type { ResolvedTheme, ThemePresetName } from "../tokens/theme.js";
export type ThemeContextValue = Readonly<{
    theme: ResolvedTheme;
    /** Null while a custom theme is active. */
    presetName: ThemePresetName | null;
    setPreset: (preset: ThemePresetName) => void;
    /** Null when the app shows its theme as it is. */
    appearance: ThemeAppearance | null;
    setAppearance: (appearance: ThemeAppearance) => void;
    /** Moving parts jump to their end instead. */
    reducedMotion: boolean;
    /** Inside a `ThemeRegion`, the values the rest of the page uses. */
    page?: ThemeContextValue;
}>;
export declare const ThemeContext: import("react").Context<Readonly<{
    theme: ResolvedTheme;
    /** Null while a custom theme is active. */
    presetName: ThemePresetName | null;
    setPreset: (preset: ThemePresetName) => void;
    /** Null when the app shows its theme as it is. */
    appearance: ThemeAppearance | null;
    setAppearance: (appearance: ThemeAppearance) => void;
    /** Moving parts jump to their end instead. */
    reducedMotion: boolean;
    /** Inside a `ThemeRegion`, the values the rest of the page uses. */
    page?: ThemeContextValue;
}> | null>;
export declare const useThemeContext: () => ThemeContextValue;
