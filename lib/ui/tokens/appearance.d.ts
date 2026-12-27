import { z } from "zod";
import type { Theme, ThemePresetName } from "./theme.js";
/** `system` follows the phone's or computer's own light or dark setting. */
export declare const themeAppearances: readonly ["system", "light", "dark"];
export type ThemeAppearance = (typeof themeAppearances)[number];
export declare const ThemeAppearanceSchema: z.ZodType<ThemeAppearance>;
/** The scheme to show. A device that does not say counts as light. */
export declare const resolveAppearance: (appearance: ThemeAppearance, systemScheme: string | null | undefined) => Theme["scheme"];
/**
 * The theme for one scheme. A preset knows its own counterpart. A custom theme
 * has none, so it stays as it is unless `alternate` fits.
 */
export declare const pickThemeForScheme: (preset: ThemePresetName | Theme, alternate: ThemePresetName | Theme | undefined, scheme: Theme["scheme"]) => ThemePresetName | Theme;
/** A preset's theme, or a custom one with every recipe value filled in. */
export declare const toTheme: (theme: ThemePresetName | Theme) => import("./theme.js").ResolvedTheme;
