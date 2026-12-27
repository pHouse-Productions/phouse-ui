import type { Theme } from "@phouse/ui";
import { StyleSheet, View } from "react-native";

/** Shows a theme's own canvas and accent, whatever theme is active. */
export const ThemeSwatch = ({ theme: { colors } }: { theme: Theme }) => (
  <View
    style={[
      styles.swatch,
      { backgroundColor: colors.canvas, borderColor: colors.controlBorder },
    ]}
  >
    <View style={[styles.accent, { backgroundColor: colors.accent }]} />
  </View>
);

const styles = StyleSheet.create({
  swatch: {
    alignItems: "center",
    borderRadius: 4,
    borderWidth: 1,
    height: 18,
    justifyContent: "center",
    width: 18,
  },
  accent: { borderRadius: 4, height: 8, width: 8 },
});
