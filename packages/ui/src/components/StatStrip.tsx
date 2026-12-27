import { View } from "react-native";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import type { StatusTone } from "../tokens/theme";
import { useOwnWidth } from "./ResponsiveGrid";
import { Text, type TextTone } from "./Text";

export type StatItem = {
  label: string;
  value: string | number;
  tone?: StatusTone;
  hint?: string;
  testID?: string;
};

export type StatStripProps = SlotProps<"StatStrip"> & {
  items: readonly StatItem[];
  variant?: "surface" | "subtle" | "flat";
  "aria-label"?: string;
  testID?: string;
};

const toTextTone = (tone: StatusTone | undefined): TextTone =>
  !tone || tone === "neutral" ? "default" : tone;

/** Compact responsive figure strip split by hairlines instead of separate cards. */
export const StatStrip = ({
  items,
  variant = "surface",
  "aria-label": ariaLabel,
  testID,
  styles: slotStyles,
  style,
}: StatStripProps) => {
  const styles = useStyles();
  const slot = useSlots("StatStrip", slotStyles);
  const { width, onLayout } = useOwnWidth();
  if (items.length === 0) return null;
  const isNarrow = width < 560;
  const columns =
    items.length <= 1 || width < 320
      ? 1
      : isNarrow
        ? 2
        : Math.min(items.length, 4);
  return (
    <View
      role="list"
      aria-label={ariaLabel}
      onLayout={onLayout}
      testID={testID}
      style={slot("root", [styles.root, styles[variant]], style)}
    >
      {items.map((item, i) => (
        <View
          key={`${i}-${item.label}`}
          role="listitem"
          testID={item.testID}
          style={slot("item", [
            styles.item,
            { width: `${100 / columns}%` },
            i % columns !== 0 && styles.divL,
            i >= columns && styles.divT,
          ])}
        >
          <Text
            variant="caption"
            tone="muted"
            numberOfLines={1}
            style={slot("label", styles.label)}
          >
            {item.label}
          </Text>
          <Text
            variant={isNarrow ? "section" : "title"}
            tone={toTextTone(item.tone)}
            tabular
            numberOfLines={1}
            style={slot("value")}
          >
            {item.value}
          </Text>
          {item.hint && (
            <Text
              variant="caption"
              tone="subtle"
              tabular
              numberOfLines={1}
              style={slot("hint")}
            >
              {item.hint}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => {
    const { space } = getDensityScale(density);
    return {
      root: {
        alignSelf: "stretch",
        borderRadius: radii.lg,
        flexDirection: "row",
        flexWrap: "wrap",
        overflow: "hidden",
      },
      surface: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: borders.width,
      },
      subtle: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
        borderWidth: borders.width,
      },
      flat: { backgroundColor: "transparent" },
      item: {
        gap: spacing.xxs,
        minWidth: 0,
        paddingHorizontal: space(spacing.lg),
        paddingVertical: space(spacing.md),
      },
      divL: { borderLeftColor: colors.border, borderLeftWidth: borders.width },
      divT: { borderTopColor: colors.border, borderTopWidth: borders.width },
      label: { fontWeight: "500" },
    };
  },
);
