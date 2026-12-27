import { createContext, useContext } from "react";
import type { ThemeAppearance } from "../tokens/appearance";
import type { ResolvedTheme, ThemePresetName } from "../tokens/theme";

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

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export const useThemeContext = (): ThemeContextValue => {
  const value = useContext(ThemeContext);
  if (!value)
    throw new Error("pHouse UI components must render inside <UIProvider>.");
  return value;
};
