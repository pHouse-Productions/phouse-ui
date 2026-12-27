import { themePresetNames, themePresets } from "@phouse/ui";
import { ThemeSwatch } from "./ThemeSwatch";

export const presetOptions = themePresetNames.map((name) => ({
  value: name,
  label: themePresets[name].label,
  description: themePresets[name].description,
  leading: <ThemeSwatch theme={themePresets[name]} />,
}));
