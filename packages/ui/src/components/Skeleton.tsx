import { useEffect, useState } from "react";
import {
  Animated,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useReducedMotion } from "../platform/useReducedMotion";
import { isWeb } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";

export type SkeletonProps = SlotProps<"Skeleton"> & {
  /** The shape of what is on its way. Defaults to `rect`. */
  variant?: "rect" | "text" | "circle" | "card";
  width?: DimensionValue;
  height?: number;
  /** Corner size of `rect` and `text`. */
  radius?: number;
  /** Lines of `text`, also inside a `card`. */
  lines?: number;
  /** Says what loads, such as "Loading jobs". Without it, it is decoration. */
  "aria-label"?: string;
  testID?: string;
};

/** Fades up and down, and holds still for people who turned motion off. */
const usePulse = () => {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced) {
      opacity.setValue(1);
      return;
    }
    const fade = (toValue: number) =>
      Animated.timing(opacity, {
        toValue,
        duration: 700,
        useNativeDriver: !isWeb,
      });
    const animation = Animated.loop(Animated.sequence([fade(0.5), fade(1)]));
    animation.start();
    return () => animation.stop();
  }, [reduced, opacity]);
  return opacity;
};

/** Holds the place of content that is still loading. */
export const Skeleton = ({
  variant = "rect",
  width,
  height,
  radius,
  lines = 3,
  "aria-label": ariaLabel,
  testID,
  styles: slotStyles,
  style,
}: SkeletonProps) => {
  const { radii, typeScale } = useTheme();
  const styles = useStyles();
  const slot = useSlots("Skeleton", slotStyles);
  const cardSlot = useSlots("Card", undefined);
  const opacity = usePulse();

  const shape = (own: StyleProp<ViewStyle>, key?: number) => (
    <View key={key} style={slot("shape", [styles.shape, own])} />
  );
  const { fontSize, lineHeight } = typeScale.body;
  const text = (
    <View style={{ gap: Math.max(6, lineHeight - fontSize) }}>
      {Array.from({ length: Math.max(1, lines) }, (_, index) =>
        shape(
          {
            borderRadius: radius ?? radii.sm,
            height: fontSize,
            // The last line of a paragraph rarely fills the row.
            width: index > 0 && index === lines - 1 ? "60%" : "100%",
          },
          index,
        ),
      )}
    </View>
  );
  const diameter = height ?? (typeof width === "number" ? width : 40);
  const content = {
    rect: () =>
      shape({
        borderRadius: radius ?? radii.md,
        height: height ?? 80,
        width: "100%",
      }),
    text: () => text,
    circle: () =>
      shape({ borderRadius: radii.full, height: diameter, width: diameter }),
    card: () => (
      <View
        style={slot(
          "card",
          cardSlot(["root", "default"], [styles.card, { minHeight: height }]),
        )}
      >
        <View style={cardSlot("content", styles.cardContent)}>
          {shape({
            borderRadius: radii.sm,
            height: fontSize + 4,
            width: "45%",
          })}
          {text}
        </View>
      </View>
    ),
  }[variant];

  return (
    <Animated.View
      {...(ariaLabel === undefined
        ? { "aria-hidden": true }
        : { role: "status", "aria-label": ariaLabel, "aria-busy": true })}
      testID={testID}
      style={[
        slot(
          "root",
          variant === "circle"
            ? { width: diameter }
            : { alignSelf: width === undefined ? "stretch" : undefined, width },
          style,
        ),
        { opacity },
      ]}
    >
      {content()}
    </Animated.View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => ({
    // Clear on the page, on a card and in a dark theme alike.
    shape: { backgroundColor: colors.surfacePressed },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: borders.width,
    },
    cardContent: {
      gap: spacing.lg,
      padding: getDensityScale(density).space(spacing.lg),
    },
  }),
);
