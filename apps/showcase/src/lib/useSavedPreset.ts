import {
  defaultThemePreset,
  ThemePresetNameSchema,
  type ThemePresetName,
} from "@phouse/ui";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { themeStorageKey } from "./themeStorageKey";

/** The saved theme. `null` until storage answers, then never null again. */
export const useSavedPreset = () => {
  const [preset, setPreset] = useState<ThemePresetName | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(themeStorageKey)
      .then((saved) =>
        ThemePresetNameSchema.catch(defaultThemePreset).parse(saved),
      )
      .catch(() => defaultThemePreset)
      .then((saved) => setPreset((current) => current ?? saved));
  }, []);

  const savePreset = useCallback((next: ThemePresetName) => {
    setPreset(next);
    // A theme that cannot be saved still applies for this visit.
    AsyncStorage.setItem(themeStorageKey, next).catch(() => undefined);
  }, []);

  return { preset, savePreset };
};
