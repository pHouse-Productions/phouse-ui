import { contrastRatio, isHexColor, mixColors } from "./contrast";
import type { SlotStyles, ThemeComponentStyles } from "./componentSlots";
import type { Density } from "./density";
import { layerStyle } from "./layerStyle";
import type { MotionOverrides, ThemeMotion } from "./motion";
import { resolveTheme, themePresets } from "./presets";
import type {
  TextVariant,
  ThemeRadii,
  ThemeSpacing,
  TypeStyle,
} from "./scales";
import type { ThemeShadows } from "./shadows";
import type {
  ColorToken,
  ResolvedTheme,
  Theme,
  ThemeBorders,
  ThemeColors,
  ThemeFonts,
  ThemePresetName,
  ThemeRegionColors,
  ThemeRegionName,
  ThemeRegions,
} from "./theme";
import { themeRegionNames } from "./theme";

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

export type ThemeComponentFactory = (
  theme: ResolvedTheme,
) => ThemeComponentStyles;

const accentTokens = [
  "accent",
  "accentHover",
  "accentPressed",
  "onAccent",
  "accentSoft",
  "accentText",
  "focusRing",
] as const satisfies readonly ColorToken[];
type AccentToken = (typeof accentTokens)[number];
type AccentColors = Pick<ThemeColors, AccentToken>;

const white = "#FFFFFF";
const black = "#000000";
const textContrast = 4.5;
const markContrast = 3;

/** Copies `base` with every defined override applied. */
const merge = <T extends object>(base: T, overrides: Partial<T> = {}): T => ({
  ...base,
  ...Object.fromEntries(
    Object.entries(overrides).filter(([, value]) => value !== undefined),
  ),
});

const lowestContrast = (color: string, others: readonly string[]) =>
  Math.min(...others.map((other) => contrastRatio(color, other)));

/** The first candidate that reads on every surface, else the clearest one. */
const pickReadable = (
  candidates: readonly string[],
  surfaces: readonly string[],
  minimum: number,
): string =>
  candidates.find((color) => lowestContrast(color, surfaces) >= minimum) ??
  candidates.reduce((best, color) =>
    lowestContrast(color, surfaces) > lowestContrast(best, surfaces)
      ? color
      : best,
  );

/** `color`, then steps toward each ink until one stands out enough. */
const shades = (color: string, inks: readonly string[]): string[] => [
  color,
  ...inks.flatMap((ink) =>
    Array.from({ length: 20 }, (_, step) =>
      mixColors(color, ink, (step + 1) / 20),
    ),
  ),
];

/** Hover and press move away from the label color, so the label stays clear. */
const shadeFill = (accent: string, label: string, amount: number): string => {
  const [away, toward] =
    contrastRatio(label, black) > contrastRatio(label, white)
      ? [black, white]
      : [white, black];
  // A near-black or near-white fill has no room left in that direction.
  const target = contrastRatio(accent, away) < 1.5 ? toward : away;
  return mixColors(accent, target, amount);
};

/**
 * Fills in the accent tokens the caller left out. A new `accent` derives all of
 * them. Otherwise the base values stay, unless one no longer reads next to an
 * override.
 */
const deriveAccent = (
  colors: ThemeColors,
  scheme: Theme["scheme"],
  given: Partial<AccentColors>,
): AccentColors => {
  const { accent } = colors;
  const surfaces = [colors.canvas, colors.surface, colors.surfaceRaised];
  const inks = [colors.text, white, black];
  const newAccent = given.accent !== undefined;
  const start = (token: AccentToken) => (newAccent ? accent : colors[token]);

  const fills = newAccent
    ? [accent, given.accentHover ?? accent, given.accentPressed ?? accent]
    : [accent, colors.accentHover, colors.accentPressed];
  const onAccent =
    given.onAccent ??
    pickReadable([colors.onAccent, white, black], fills, textContrast);
  const fill = (token: "accentHover" | "accentPressed", amount: number) =>
    given[token] ??
    (newAccent ? shadeFill(accent, onAccent, amount) : colors[token]);
  const accentSoft =
    given.accentSoft ??
    (newAccent
      ? mixColors(colors.surface, accent, scheme === "dark" ? 0.2 : 0.1)
      : colors.accentSoft);
  return {
    accent,
    accentHover: fill("accentHover", 0.12),
    accentPressed: fill("accentPressed", 0.24),
    onAccent,
    accentSoft,
    accentText:
      given.accentText ??
      pickReadable(
        shades(start("accentText"), inks),
        [...surfaces, accentSoft],
        textContrast,
      ),
    focusRing:
      given.focusRing ??
      pickReadable(shades(start("focusRing"), inks), surfaces, markContrast),
  };
};

const resolveColors = (
  base: ThemeColors,
  scheme: Theme["scheme"],
  overrides: Partial<ThemeColors> = {},
): ThemeColors => {
  const colors = merge(base, overrides);
  const given: Partial<AccentColors> = Object.fromEntries(
    accentTokens
      .filter((token) => overrides[token] !== undefined)
      .map((token) => [token, overrides[token]]),
  );
  const invalid = Object.entries(given).find(([, value]) => !isHexColor(value));
  if (invalid)
    throw new Error(
      `createTheme: "${invalid[0]}" must be a #RRGGBB color, received "${invalid[1]}".`,
    );
  return Object.keys(given).length === 0
    ? colors
    : { ...colors, ...deriveAccent(colors, scheme, given) };
};

const resolveRegion = (
  theme: ResolvedTheme,
  inherited: ThemeRegionColors | undefined,
  { base, scheme, colors }: RegionOverrides,
): ThemeRegionColors => {
  if (base) {
    const preset = themePresets[base];
    const regionScheme = scheme ?? preset.scheme;
    const { accent } = theme.colors;
    return {
      scheme: regionScheme,
      colors: resolveColors(preset.colors, regionScheme, {
        accent,
        ...colors,
      }),
    };
  }
  const from = inherited ?? theme;
  const regionScheme = scheme ?? from.scheme;
  return {
    scheme: regionScheme,
    colors: resolveColors(from.colors, regionScheme, colors),
  };
};

const resolveRegions = (
  theme: ResolvedTheme,
  overrides: ThemeOverrides["regions"] = {},
  newAccent: string | undefined,
): ThemeRegions | undefined => {
  const { regions } = theme;
  const changed = themeRegionNames.flatMap((name) => {
    // A region from the base theme follows a new accent, like the page does.
    const inherited: RegionOverrides | undefined =
      newAccent !== undefined && regions?.[name]
        ? { colors: { accent: newAccent } }
        : undefined;
    const override = overrides[name] ?? inherited;
    return override
      ? [[name, resolveRegion(theme, regions?.[name], override)] as const]
      : [];
  });
  return changed.length === 0
    ? regions
    : { ...regions, ...Object.fromEntries(changed) };
};

const resolveShadows = (
  base: ThemeShadows,
  { elevation = {}, shadows }: ThemeOverrides,
): ThemeShadows => {
  const { raised, overlay } = elevation;
  const fromElevation = merge(base, {
    sm: raised === undefined ? undefined : { boxShadow: raised },
    lg: overlay === undefined ? undefined : { boxShadow: overlay },
  });
  return merge(fromElevation, shadows);
};

const resolveMotion = (
  base: ThemeMotion,
  overrides: MotionOverrides = {},
): ThemeMotion => ({
  duration: merge(base.duration, overrides.duration),
  easing: merge(base.easing, overrides.easing),
  spring: merge(base.spring, overrides.spring),
  scale: merge(base.scale, overrides.scale),
  distance: merge(base.distance, overrides.distance),
});

type AnySlots = SlotStyles<Record<string, object>>;

/**
 * Later styles win property by property, so a child theme refines its base. A
 * child's shorthand, such as `padding`, clears the base's `paddingHorizontal`.
 */
const mergeSlots = (base: AnySlots = {}, next: AnySlots = {}): AnySlots => ({
  ...base,
  ...Object.fromEntries(
    Object.entries(next)
      .filter(([, style]) => style !== undefined)
      .map(([slot, style]) => [slot, layerStyle(base[slot], style)]),
  ),
});

const mergeComponents = (
  base: Readonly<Record<string, AnySlots | undefined>> = {},
  next: Readonly<Record<string, AnySlots | undefined>> = {},
): ThemeComponentStyles =>
  Object.fromEntries(
    [...new Set([...Object.keys(base), ...Object.keys(next)])].map((name) => [
      name,
      mergeSlots(base[name], next[name]),
    ]),
  );

/**
 * A new theme from a preset or another theme. The base is never changed. Set
 * `colors.accent` alone and its hover, press, label, tint, text and focus colors
 * follow, unless you pass them too.
 *
 * Call it at module level or in `useMemo`, so the theme keeps its identity.
 */
export const createTheme = (
  base: ThemePresetName | Theme,
  overrides: ThemeOverrides,
): ResolvedTheme => {
  const from =
    typeof base === "string" ? themePresets[base] : resolveTheme(base);
  const shadows = resolveShadows(from.shadows, overrides);
  const scheme = overrides.scheme ?? from.scheme;
  const typeStyle = (variant: TextVariant) =>
    merge(from.typography[variant], overrides.typography?.[variant]);
  const theme: ResolvedTheme = {
    name: overrides.name ?? "custom",
    label: overrides.label ?? "Custom theme",
    description: overrides.description ?? `Based on ${from.label}.`,
    scheme,
    headingFont: overrides.headingFont ?? from.headingFont,
    colors: resolveColors(from.colors, scheme, overrides.colors),
    radii: merge(from.radii, overrides.radii),
    spacing: merge(from.spacing, overrides.spacing),
    typography: {
      display: typeStyle("display"),
      title: typeStyle("title"),
      section: typeStyle("section"),
      body: typeStyle("body"),
      control: typeStyle("control"),
      label: typeStyle("label"),
      caption: typeStyle("caption"),
      mono: typeStyle("mono"),
    },
    fonts: merge(from.fonts, overrides.fonts),
    density: overrides.density ?? from.density,
    borders: merge(from.borders, overrides.borders),
    shadows,
    motion: resolveMotion(from.motion, overrides.motion),
    elevation: {
      raised: shadows.sm.boxShadow,
      overlay: shadows.lg.boxShadow,
    },
    components: from.components,
    regions: from.regions,
  };
  const { components, regions } = overrides;
  return {
    ...theme,
    components: mergeComponents(
      from.components,
      typeof components === "function" ? components(theme) : components,
    ),
    regions: resolveRegions(theme, regions, overrides.colors?.accent),
  };
};
