import { IconButton, Select, useResponsive, useTheme } from "@phouse/ui";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { View } from "react-native";
import { applySkin } from "../features/themeBuilder/customTheme";
import { skins, type SkinName } from "../features/themeBuilder/skins";
import { skinThemes } from "../features/themeBuilder/skinThemes";
import { useThemeBuilder } from "../features/themeBuilder/ThemeBuilderContext";
import { presetOptions } from "./presetOptions";
import { ThemeSwatch } from "./ThemeSwatch";

const presetChoices = presetOptions.map((option) => ({
  ...option,
  group: "Base presets",
}));
const skinChoices = skinThemes.map(({ name, theme }) => ({
  value: name,
  label: skins[name].label,
  description: skins[name].description,
  leading: <ThemeSwatch theme={theme} />,
  group: "Visual worlds",
}));
const choices = [...presetChoices, ...skinChoices];
type Choice = (typeof choices)[number]["value"];

const isSkin = (choice: Choice): choice is SkinName => choice in skins;

const swatchOnly = {
  trigger: { justifyContent: "center", paddingHorizontal: 0 },
  value: { display: "none" },
} as const;

/** Every preset and skin, from any screen. */
export const ThemeSwitcher = () => {
  const { presetName, setPreset } = useTheme();
  const { isDesktop, isWide } = useResponsive();
  const { customization, setCustomization } = useThemeBuilder();
  const current = customization.skin ?? presetName;
  const choose = (choice: Choice) => {
    if (isSkin(choice)) setCustomization(applySkin(choice));
    else setPreset(choice);
  };
  const index = choices.findIndex(({ value }) => value === current);
  const next = choices[(index + 1) % choices.length];
  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      <View style={{ width: isDesktop ? 220 : isWide ? 212 : 64 }}>
        <Select
          aria-label="Theme"
          size="sm"
          options={choices}
          value={current}
          placeholder="Custom theme"
          onValueChange={choose}
          // A phone has room for the swatch and the arrow. The name is in the menu.
          styles={isWide ? undefined : swatchOnly}
          testID="theme-switcher"
        />
      </View>
      {isDesktop && next && (
        <IconButton
          icon={ChevronRight}
          variant="outline"
          size="sm"
          aria-label={`Next theme: ${next.label}`}
          onPress={() => choose(next.value)}
          testID="theme-next"
        />
      )}
    </View>
  );
};
