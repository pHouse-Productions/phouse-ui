import { useContext, useMemo, useState, type ReactNode } from "react";
import {
  StyleSheet,
  useColorScheme,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import {
  pickThemeForScheme,
  resolveAppearance,
  toTheme,
  type ThemeAppearance,
} from "../tokens/appearance";
import { useDeviceReducedMotion } from "../platform/useReducedMotion";
import { defaultThemePreset } from "../tokens/presets";
import type { ResolvedTheme, Theme, ThemePresetName } from "../tokens/theme";
import { resolveFonts } from "./fonts";
import { ThemeContext, useThemeContext } from "./ThemeContext";

export type ThemeProviderProps = {
  children: ReactNode;
  /** Starting preset or custom theme when the provider owns the choice. */
  defaultPreset?: ThemePresetName | Theme;
  /**
   * Controls the theme from outside: a preset name, for example from saved
   * settings, or a `createTheme` result. Keep a custom theme's identity stable.
   */
  preset?: ThemePresetName | Theme;
  /** Runs when something inside calls `setPreset`. */
  onPresetChange?: (preset: ThemePresetName) => void;
  /**
   * Shows the light or the dark side of the theme, or follows the device with
   * "system". Leave it out to show the theme exactly as it is.
   */
  appearance?: ThemeAppearance;
  /** Starting choice when the provider owns it. */
  defaultAppearance?: ThemeAppearance;
  /** Runs when something inside calls `setAppearance`. */
  onAppearanceChange?: (appearance: ThemeAppearance) => void;
  /**
   * The other side of a custom theme, such as its dark version. Presets already
   * know theirs. Keep its identity stable too.
   */
  alternatePreset?: ThemePresetName | Theme;
  /**
   * Turns movement off or on, for a setting in your app or a steady test. Leave
   * it out to follow the device. A provider inside another one follows that one.
   */
  reducedMotion?: boolean;
};

export const ThemeProvider = ({
  children,
  defaultPreset = defaultThemePreset,
  preset,
  onPresetChange,
  appearance: controlledAppearance,
  defaultAppearance,
  onAppearanceChange,
  alternatePreset,
  reducedMotion: givenReducedMotion,
}: ThemeProviderProps) => {
  const outer = useContext(ThemeContext);
  const chosenMotion = givenReducedMotion ?? outer?.reducedMotion;
  const deviceMotion = useDeviceReducedMotion(chosenMotion === undefined);
  const reducedMotion = chosenMotion ?? deviceMotion;
  const systemScheme = useColorScheme();
  const [ownPreset, setOwnPreset] = useState(defaultPreset);
  const [ownAppearance, setOwnAppearance] = useState(defaultAppearance);
  const chosen = preset ?? ownPreset;
  const appearance = controlledAppearance ?? ownAppearance;
  const active =
    appearance === undefined
      ? chosen
      : pickThemeForScheme(
          chosen,
          alternatePreset,
          resolveAppearance(appearance, systemScheme),
        );
  // Keeps its identity when only a setting changes, as styles need.
  const theme = useMemo(() => toTheme(active), [active]);
  const value = useMemo(
    () => ({
      theme,
      presetName: typeof active === "string" ? active : null,
      setPreset: (next: ThemePresetName) => {
        setOwnPreset(next);
        onPresetChange?.(next);
      },
      appearance: appearance ?? null,
      setAppearance: (next: ThemeAppearance) => {
        setOwnAppearance(next);
        onAppearanceChange?.(next);
      },
      reducedMotion,
    }),
    [
      theme,
      active,
      onPresetChange,
      appearance,
      onAppearanceChange,
      reducedMotion,
    ],
  );
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

/** The active theme, the preset setter, and the tokens screens style with. */
export const useTheme = () => {
  const { theme, presetName, setPreset, appearance, setAppearance } =
    useThemeContext();
  return {
    theme,
    presetName,
    setPreset,
    /** Null while the app shows its theme as it is. */
    appearance,
    setAppearance,
    colors: theme.colors,
    isDark: theme.scheme === "dark",
    spacing: theme.spacing,
    radii: theme.radii,
    typeScale: theme.typography,
    /** Font families with platform faces filled in. */
    fonts: resolveFonts(theme),
    density: theme.density,
    borders: theme.borders,
    shadows: theme.shadows,
    motion: theme.motion,
  };
};

/**
 * Declares a themed StyleSheet once at module level and returns the hook that
 * reads it. Each theme's sheet is created on first use and then reused.
 */
export const createThemedStyles = <
  T extends Record<string, ViewStyle | TextStyle>,
>(
  factory: (theme: ResolvedTheme) => T,
) => {
  const cache = new WeakMap<ResolvedTheme, Readonly<T>>();
  return (): Readonly<T> => {
    const { theme } = useThemeContext();
    const cached = cache.get(theme);
    if (cached) return cached;
    const created = StyleSheet.create(factory(theme));
    cache.set(theme, created);
    return created;
  };
};
