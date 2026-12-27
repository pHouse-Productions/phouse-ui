import type { ThemeComponentStyles } from "./componentSlots.js";
import type { Density } from "./density.js";
import type { MotionOverrides } from "./motion.js";
import type { TextVariant, ThemeRadii, ThemeSpacing, TypeStyle } from "./scales.js";
import type { ThemeShadows } from "./shadows.js";
import type { ResolvedTheme, Theme, ThemeBorders, ThemeColors, ThemeFonts, ThemePresetName, ThemeRegionName } from "./theme.js";
export type RegionOverrides = Readonly<{
    /**
     * The preset the region's colors start from, with this theme's accent. Leave
     * it out to start from the theme's own colors.
     */
    base?: ThemePresetName;
    scheme?: Theme["scheme"];
    colors?: Partial<ThemeColors>;
}>;
export type ThemeOverrides = Readonly<{
    /** Defaults to "custom". */
    name?: string;
    label?: string;
    description?: string;
    scheme?: Theme["scheme"];
    headingFont?: Theme["headingFont"];
    /** Accent colors must be #RRGGBB, because related tokens derive from them. */
    colors?: Partial<ThemeColors>;
    radii?: Partial<ThemeRadii>;
    spacing?: Partial<ThemeSpacing>;
    typography?: Readonly<Partial<Record<TextVariant, Partial<TypeStyle>>>>;
    /** CSS shadows only. `shadows.sm` and `shadows.lg` win over these. */
    elevation?: Partial<Theme["elevation"]>;
    fonts?: ThemeFonts;
    density?: Density;
    borders?: Partial<ThemeBorders>;
    shadows?: Partial<ThemeShadows>;
    /** Durations, curves, spring, scales and distances. Change any part. */
    motion?: MotionOverrides;
    /**
     * Slot styles for every instance. They add to the base theme's own. A function
     * gets the finished tokens, so styles can follow the accent and corners.
     */
    components?: ThemeComponentStyles | ThemeComponentFactory;
    /** Gives the side menu or the top bar its own colors. */
    regions?: Readonly<Partial<Record<ThemeRegionName, RegionOverrides>>>;
}>;
export type ThemeComponentFactory = (theme: ResolvedTheme) => ThemeComponentStyles;
/**
 * A new theme from a preset or another theme. The base is never changed. Set
 * `colors.accent` alone and its hover, press, label, tint, text and focus colors
 * follow, unless you pass them too.
 *
 * Call it at module level or in `useMemo`, so the theme keeps its identity.
 */
export declare const createTheme: (base: ThemePresetName | Theme, overrides: ThemeOverrides) => ResolvedTheme;
