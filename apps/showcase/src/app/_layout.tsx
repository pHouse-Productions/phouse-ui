import { UIProvider, useTheme, type ThemePresetName } from "@phouse/ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Slot } from "expo-router";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { Platform } from "react-native";
import { ShowcaseShell } from "../components/ShowcaseShell";
import { fontFiles } from "../config/fontFiles";
import {
  applyCustomization,
  noCustomization,
  withSystemFonts,
} from "../features/themeBuilder/customTheme";
import { ThemeBuilderContext } from "../features/themeBuilder/ThemeBuilderContext";
import { ReducedMotionContext } from "../features/motion/ReducedMotionContext";
import { useDocumentTheme } from "../lib/useDocumentTheme";
import { useSavedPreset } from "../lib/useSavedPreset";

// One failure shows at once here, so the demo can explain it. A real app would
// keep the automatic retries.
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

const RootLayout = () => {
  const { preset, savePreset } = useSavedPreset();
  return (
    <QueryClientProvider client={queryClient}>
      {preset && <ThemedApp preset={preset} savePreset={savePreset} />}
    </QueryClientProvider>
  );
};

const ThemedApp = ({
  preset,
  savePreset,
}: {
  preset: ThemePresetName;
  savePreset: (preset: ThemePresetName) => void;
}) => {
  const [customization, setCustomization] = useState(noCustomization);
  const [reducedMotion, setReducedMotion] = useState<boolean>();
  const motionSetting = useMemo(
    () => ({ reducedMotion, setReducedMotion }),
    [reducedMotion],
  );
  const [fontsLoaded] = useFonts(fontFiles);
  // A browser swaps each font in by itself. A phone needs a new render.
  const fontsReady = fontsLoaded || Platform.OS === "web";
  const { skin, accent, radius, density, borderWeight } = customization;
  // Typing an accent must not rebuild every style until the color is valid.
  const active = useMemo(() => {
    const theme = applyCustomization(preset, {
      accentText: null,
      skin,
      accent,
      radius,
      density,
      borderWeight,
    });
    return fontsReady ? theme : withSystemFonts(theme);
  }, [preset, skin, accent, radius, density, borderWeight, fontsReady]);
  const builder = useMemo(
    () => ({
      basePreset: preset,
      setBasePreset: savePreset,
      customization,
      setCustomization,
      fontsReady,
    }),
    [preset, savePreset, customization, fontsReady],
  );
  return (
    <ThemeBuilderContext.Provider value={builder}>
      <ReducedMotionContext.Provider value={motionSetting}>
        <UIProvider
          preset={active}
          reducedMotion={reducedMotion}
          onPresetChange={(next) => {
            setCustomization(noCustomization);
            savePreset(next);
          }}
        >
          <ThemedShell />
        </UIProvider>
      </ReducedMotionContext.Provider>
    </ThemeBuilderContext.Provider>
  );
};

const ThemedShell = () => {
  const { theme } = useTheme();
  useDocumentTheme();
  // The status bar sits on the top bar, which can be dark in a light theme.
  const { scheme } = theme.regions?.topBar ?? theme;
  return (
    <>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <ShowcaseShell>
        <Slot />
      </ShowcaseShell>
    </>
  );
};

export default RootLayout;
