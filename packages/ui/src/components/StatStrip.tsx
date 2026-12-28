import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useCssTransition } from "../platform/useMotion";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import type { StatusTone } from "../tokens/theme";
import { getLinkProps, type LinkTarget } from "./linkProps";
import { useOwnWidth } from "./ResponsiveGrid";
import { Text, type TextTone } from "./Text";

/** With `onPress` or `href` the whole figure is a button or a link. */
export type StatItem = LinkTarget & {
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
        <Stat
          key={`${i}-${item.label}`}
          item={item}
          slot={slot}
          isNarrow={isNarrow}
          width={`${100 / columns}%`}
          divider={[
            i % columns !== 0 && styles.divL,
            i >= columns && styles.divT,
          ]}
        />
      ))}
    </View>
  );
};

const Stat = ({
  item,
  slot,
  isNarrow,
  width,
  divider,
}: {
  item: StatItem;
  slot: SlotResolver<"StatStrip">;
  isNarrow: boolean;
  width: `${number}%`;
  divider: StyleProp<ViewStyle>;
}) => {
  const styles = useStyles();
  const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const transition = useCssTransition("background-color", "fast");
  const { label, value, tone, hint, testID } = item;
  const link = getLinkProps(item);
  const words = (
    <>
      <Text
        variant="caption"
        tone="muted"
        numberOfLines={1}
        style={slot("label", styles.label)}
      >
        {label}
      </Text>
      <Text
        variant={isNarrow ? "section" : "title"}
        tone={toTextTone(tone)}
        tabular
        numberOfLines={1}
        style={slot("value")}
      >
        {value}
      </Text>
      {hint && (
        <Text
          variant="caption"
          tone="subtle"
          tabular
          numberOfLines={1}
          style={slot("hint")}
        >
          {hint}
        </Text>
      )}
    </>
  );
  if (!link)
    return (
      <View
        role="listitem"
        testID={testID}
        style={slot("item", [styles.item, { width }, divider])}
      >
        {words}
      </View>
    );
  return (
    <View role="listitem" style={{ width }}>
      <Pressable
        {...interactionProps}
        {...link}
        aria-label={[label, value, hint]
          .filter((part) => part !== undefined && part !== "")
          .join(", ")}
        testID={testID}
        style={slot(
          ["item", hovered && "itemHovered", pressed && "itemPressed"],
          [
            styles.item,
            styles.itemFill,
            divider,
            transition,
            hovered && styles.itemHovered,
            pressed && styles.itemPressed,
            focusRing,
          ],
        )}
      >
        {words}
      </Pressable>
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
      // As tall as the figures beside it, so its whole cell takes the press.
      itemFill: { flexGrow: 1 },
      itemHovered: { backgroundColor: colors.surfaceHover },
      itemPressed: { backgroundColor: colors.surfaceHover, opacity: 0.8 },
      divL: { borderLeftColor: colors.border, borderLeftWidth: borders.width },
      divT: { borderTopColor: colors.border, borderTopWidth: borders.width },
      label: { fontWeight: "500" },
    };
  },
);
