import {
  createTheme,
  type ThemeOverrides,
} from "@phouse/ui/tokens/createTheme";
import type {
  Theme,
  ThemeColors,
  ThemePresetName,
} from "@phouse/ui/tokens/theme";
import { z } from "zod";
import {
  borderWeights,
  radiusFeels,
  skins,
  type Feel,
  type Skin,
  type SkinName,
} from "./skins";

export const AccentColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-f]{6}$/i, "Enter # and 6 digits, like #0F766E")
  .toUpperCase();
export type AccentColor = z.infer<typeof AccentColorSchema>;

export const accentSwatches: readonly { name: string; color: AccentColor }[] = [
  { name: "Cobalt", color: "#1F4FD8" },
  { name: "Teal", color: "#0F766E" },
  { name: "Forest", color: "#2F6B3C" },
  { name: "Plum", color: "#7B3F8C" },
  { name: "Burgundy", color: "#9B2743" },
  { name: "Rust", color: "#B4532A" },
  { name: "Brass", color: "#C69335" },
  { name: "Slate", color: "#4A5A70" },
];

export type Customization = Feel & {
  /** A full recipe with its own base preset. Null builds on the saved preset. */
  skin: SkinName | null;
  /** What the accent field holds, valid or not. Null until someone edits it. */
  accentText: string | null;
  /** The last valid accent. Null keeps the skin's or preset's own. */
  accent: AccentColor | null;
};

/** What every preset looks like before anything changes. */
const presetFeel: Feel = {
  radius: "standard",
  density: "regular",
  borderWeight: "hairline",
};

export const noCustomization: Customization = {
  skin: null,
  accentText: null,
  accent: null,
  ...presetFeel,
};

/** One click: the skin's look, with every control set to match it. */
export const applySkin = (skin: SkinName): Customization => ({
  ...noCustomization,
  skin,
  ...skins[skin].feel,
});

/** Applies valid text at once and keeps the last valid accent otherwise. */
export const editAccent = (
  current: Customization,
  accentText: string,
): Customization => {
  const { data } = AccentColorSchema.safeParse(accentText);
  return { ...current, accentText, accent: data ?? current.accent };
};

export const getAccentError = ({
  accentText,
}: Customization): string | undefined =>
  accentText === null
    ? undefined
    : AccentColorSchema.safeParse(accentText).error?.issues[0]?.message;

/** Leaves out the tokens a new accent works out for itself. */
const withAccent = (
  colors: Partial<ThemeColors> = {},
  accent: AccentColor,
): Partial<ThemeColors> => {
  const {
    accentHover,
    accentPressed,
    onAccent,
    accentSoft,
    accentText,
    focusRing,
    ...rest
  } = colors;
  return { ...rest, accent };
};

/** The look, with the person's own choices on top. */
const getRecipe = (
  preset: ThemePresetName,
  { skin, accent, radius, density, borderWeight }: Customization,
): { base: ThemePresetName; overrides: ThemeOverrides } => {
  const {
    base = preset,
    label,
    description,
    feel = presetFeel,
    look = {},
  }: Partial<Skin> = skin ? skins[skin] : {};
  return {
    base,
    overrides: {
      ...(label && { label, description }),
      ...look,
      ...(accent && { colors: withAccent(look.colors, accent) }),
      ...(radius !== feel.radius && { radii: radiusFeels[radius] }),
      ...(density !== feel.density && { density }),
      ...(borderWeight !== feel.borderWeight && {
        borders: borderWeights[borderWeight],
      }),
    },
  };
};

/** The preset itself until something is customized. */
export const applyCustomization = (
  preset: ThemePresetName,
  customization: Customization,
): ThemePresetName | Theme => {
  const { base, overrides } = getRecipe(preset, customization);
  return Object.keys(overrides).length === 0
    ? base
    : createTheme(base, overrides);
};

/** Text in the platform's own faces, until the theme's fonts are loaded. */
export const withSystemFonts = (
  theme: ThemePresetName | Theme,
): ThemePresetName | Theme =>
  typeof theme === "string" ? theme : { ...theme, fonts: {} };

const lineWidth = 78;

/** A value as source code, on one line when it fits. */
const toSource = (value: unknown, indent: number, used: number): string => {
  if (typeof value !== "object" || value === null) return JSON.stringify(value);
  // Only easing curves are lists, and they are short.
  if (Array.isArray(value)) return `[${value.join(", ")}]`;
  const entries = Object.entries(value);
  const line = `{ ${entries.map(([key, item]) => `${key}: ${toSource(item, 0, -Infinity)}`).join(", ")} }`;
  if (used + line.length <= lineWidth) return line;
  const pad = " ".repeat(indent + 2);
  const lines = entries.map(([key, item]) => {
    const start = `${pad}${key}: `;
    return `${start}${toSource(item, indent + 2, start.length)},`;
  });
  return ["{", ...lines, `${" ".repeat(indent)}}`].join("\n");
};

export const getThemeSnippet = (
  preset: ThemePresetName,
  customization: Customization,
): string => {
  const { base, overrides } = getRecipe(preset, customization);
  const { components } = overrides;
  // A recipe may work its styles out from the tokens. Show what they come to.
  const source =
    typeof components === "function"
      ? { ...overrides, components: components(createTheme(base, overrides)) }
      : overrides;
  return [
    `const brandTheme = createTheme("${base}", {`,
    ...Object.entries(source).map(([key, value]) => {
      const start = `  ${key}: `;
      return `${start}${toSource(value, 2, start.length)},`;
    }),
    "});",
    "<UIProvider preset={brandTheme}>{app}</UIProvider>",
  ].join("\n");
};
