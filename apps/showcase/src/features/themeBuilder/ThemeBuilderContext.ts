import type { ThemePresetName } from "@phouse/ui";
import { createContext, useContext } from "react";
import type { Customization } from "./customTheme";

export type ThemeBuilder = Readonly<{
  basePreset: ThemePresetName;
  /** Changes the preset underneath and keeps the customization. */
  setBasePreset: (preset: ThemePresetName) => void;
  customization: Customization;
  setCustomization: (customization: Customization) => void;
  /** False on a phone until the font files arrive, or for good if they fail. */
  fontsReady: boolean;
}>;

export const ThemeBuilderContext = createContext<ThemeBuilder | null>(null);

export const useThemeBuilder = (): ThemeBuilder => {
  const builder = useContext(ThemeBuilderContext);
  if (!builder) throw new Error("ThemeBuilderContext is required.");
  return builder;
};
