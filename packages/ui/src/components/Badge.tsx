import { StyleSheet, View } from "react-native";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getToneColors, type StatusTone } from "../tokens/theme";
import type { IconComponent } from "./icon";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";

export type BadgeProps = SlotProps<"Badge"> & {
  children: string;
  tone?: StatusTone;
  /**
   * `pill` (default) has a soft fill. `dot` has only a colored dot and the words, for a
   * status that repeats on every row.
   */
  variant?: "pill" | "dot";
  /** Shown before the words. It takes the place of the dot. */
  icon?: IconComponent;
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
  variant = "pill",
  icon,
  dot,
  size = "md",
  styles: slotStyles,
  style,
}: BadgeProps) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const slot = useSlots("Badge", slotStyles);
  const isPlain = variant === "dot";
  const showDot =
    icon === undefined &&
    (dot ?? (isPlain || StyleSheet.flatten(slot("dot"))?.display === "flex"));
  const palette = getToneColors(colors, tone);
  const dotStyle = slot("dot", [
    styles.dot,
    { backgroundColor: palette.solid },
  ]);
  // A theme draws its dot for the pill's own fill, such as white on red.
  const plainDotStyle = [
    dotStyle,
    { backgroundColor: palette.solid },
    slotStyles?.dot,
  ];
  return (
    <View style={styles.hug}>
      <View
        style={
          isPlain
            ? slot("plain", [styles.base, styles.plain], style)
            : slot(
                ["root", tone],
                [
                  styles.base,
                  styles[size],
                  { backgroundColor: palette.soft },
                  tone === "neutral" && styles.quiet,
                ],
                style,
              )
        }
      >
        {icon && (
          <SlotIcon
            icon={icon}
            size={size === "sm" ? 12 : 14}
            color={palette.text}
            style={slot("icon")}
          />
        )}
        {showDot && <View style={isPlain ? plainDotStyle : dotStyle} />}
        <Text
          variant="caption"
          numberOfLines={1}
          style={
            isPlain
              ? slot("plainLabel", styles.label)
              : slot("label", [styles.label, { color: palette.text }])
          }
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
  plain: { minHeight: 20 },
  sm: { minHeight: 20, paddingHorizontal: 8 },
  md: { minHeight: 24, paddingHorizontal: spacing.sm + 2 },
  dot: { borderRadius: radii.full, flexShrink: 0, height: 6, width: 6 },
  label: { flexShrink: 1, fontWeight: "500", letterSpacing: 0 },
}));
