import { StyleSheet, View } from "react-native";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getToneColors, type StatusTone } from "../tokens/theme";
import { Text } from "./Text";

export type BadgeProps = SlotProps<"Badge"> & {
  children: string;
  tone?: StatusTone;
  /**
   * Adds a solid status dot before the words. Off by default, unless the theme's
   * `dot` slot sets `display: "flex"`.
   */
  dot?: boolean;
  size?: "sm" | "md";
};

export const Badge = ({
  children,
  tone = "neutral",
  dot,
  size = "md",
  styles: slotStyles,
  style,
}: BadgeProps) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const slot = useSlots("Badge", slotStyles);
  const showDot = dot ?? StyleSheet.flatten(slot("dot"))?.display === "flex";
  const palette = getToneColors(colors, tone);
  return (
    <View style={styles.hug}>
      <View
        style={slot(
          ["root", tone],
          [
            styles.base,
            styles[size],
            { backgroundColor: palette.soft },
            tone === "neutral" && styles.quiet,
          ],
          style,
        )}
      >
        {showDot && (
          <View
            style={slot("dot", [
              styles.dot,
              { backgroundColor: palette.solid },
            ])}
          />
        )}
        <Text
          variant="caption"
          numberOfLines={1}
          style={slot("label", [styles.label, { color: palette.text }])}
        >
          {children}
        </Text>
      </View>
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  hug: { flexDirection: "row", maxWidth: "100%" },
  base: {
    alignItems: "center",
    borderRadius: radii.full,
    flexDirection: "row",
    // A long label is cut off inside its cell instead of covering the next one.
    flexShrink: 1,
    gap: 6,
  },
  // Darker than a hovered row, with an edge, so it never sinks into one.
  quiet: {
    backgroundColor: colors.surfaceHover,
    borderColor: colors.border,
    borderWidth: borders.width,
  },
  sm: { minHeight: 20, paddingHorizontal: 8 },
  md: { minHeight: 24, paddingHorizontal: spacing.sm + 2 },
  dot: { borderRadius: radii.full, flexShrink: 0, height: 6, width: 6 },
  label: { flexShrink: 1, fontWeight: "500", letterSpacing: 0 },
}));
