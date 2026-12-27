import { getDensityScale, type Density } from "./density";

/**
 * Default scales. A custom theme can replace any step, so read the active values
 * from `createThemedStyles` or `useTheme` and never from here in a component.
 */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;
export type SpacingToken = keyof typeof spacing;
export type ThemeSpacing = Readonly<Record<SpacingToken, number>>;

export const radii = { sm: 4, md: 6, lg: 10, xl: 16, full: 999 } as const;
export type RadiusToken = keyof typeof radii;
export type ThemeRadii = Readonly<Record<RadiusToken, number>>;

/**
 * Overlays and tables adapt at `wide`, app navigation at `desktop`, and roomy
 * page layouts at `large`.
 */
export const breakpoints = { wide: 768, desktop: 960, large: 1200 } as const;

export type Breakpoint = "sm" | "md" | "lg" | "xl";

/** `md` starts at 768, `lg` at 960 and `xl` at 1200. */
export const resolveBreakpoint = (width: number): Breakpoint => {
  if (width >= breakpoints.large) return "xl";
  if (width >= breakpoints.desktop) return "lg";
  return width >= breakpoints.wide ? "md" : "sm";
};

export const typeScale = {
  display: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "600",
    letterSpacing: -0.6,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: "600",
    letterSpacing: -0.3,
  },
  section: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  body: { fontSize: 15, lineHeight: 22, fontWeight: "400", letterSpacing: 0 },
  control: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
    letterSpacing: 0,
  },
  label: { fontSize: 13, lineHeight: 18, fontWeight: "500", letterSpacing: 0 },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "400",
    letterSpacing: 0.1,
  },
  mono: { fontSize: 13, lineHeight: 20, fontWeight: "400", letterSpacing: 0 },
} as const;
export type TextVariant = keyof typeof typeScale;

export type FontWeight = "400" | "500" | "600" | "700" | "800" | "900";
/** `numeric` is for `tabular` text: amounts, dates and counts. */
export const fontFaceNames = ["sans", "heading", "mono", "numeric"] as const;
export type FontFace = (typeof fontFaceNames)[number];

export type TypeStyle = Readonly<{
  fontSize: number;
  lineHeight: number;
  fontWeight: FontWeight;
  letterSpacing: number;
  textTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
  /** Which of the theme's faces to use, when not the variant's usual one. */
  face?: FontFace;
}>;
export type ThemeTypography = Readonly<Record<TextVariant, TypeStyle>>;

/** Only the size of a type style, for text that keeps its own weight. */
export const textSize = ({ fontSize, lineHeight }: TypeStyle) => ({
  fontSize,
  lineHeight,
});

/** `toolbar` is the one height for a search, chips and buttons in a line. */
export type ControlSize = "sm" | "md" | "lg" | "toolbar";

/** Pointer layouts can be dense. Touch layouts keep a 44px minimum target. */
export const getControlHeight = (
  size: ControlSize,
  touch: boolean,
  density: Density = "regular",
): number => getDensityScale(density)[touch ? "touch" : "pointer"][size];

/** How tall a chip is drawn. A finger presses a taller area around it. */
export const getChipHeight = (
  touch: boolean,
  density: Density = "regular",
): number => {
  const scale = getDensityScale(density);
  return touch ? scale.chip : scale.pointer.toolbar;
};
