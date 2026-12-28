import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutRectangle,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useCssTransition } from "../platform/useMotion";
import { useResponsive } from "../platform/useResponsive";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getControlHeight } from "../tokens/scales";
import { Text } from "./Text";
import { useRovingFocus } from "./useRovingFocus";
import { useSlidingIndicator } from "./useSlidingIndicator";

export type TabItem<Value extends string> = {
  value: Value;
  label: string;
  count?: number;
  /** A number or short words beside the label, such as "2 of 5". Wins over `count`. */
  badge?: number | string;
};

export type TabsProps<Value extends string> = SlotProps<"Tabs"> & {
  items: readonly TabItem<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
  "aria-label": string;
};

const borderColors = [
  "borderColor",
  "borderTopColor",
  "borderRightColor",
  "borderBottomColor",
  "borderLeftColor",
] as const;
const paintKeys = [
  ...borderColors,
  "backgroundColor",
  "borderStyle",
  "borderWidth",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "borderRadius",
  "borderTopLeftRadius",
  "borderTopRightRadius",
  "borderBottomLeftRadius",
  "borderBottomRightRadius",
  "boxShadow",
] as const satisfies readonly (keyof ViewStyle)[];

/**
 * A theme says how a selected tab looks. That look moves to the mark that slides,
 * and the tab keeps its own size with nothing painted on it.
 */
const splitSelected = (
  tab: StyleProp<ViewStyle>,
  selected: StyleProp<ViewStyle>,
): { paint: ViewStyle; rest: ViewStyle } => {
  const plain: ViewStyle = StyleSheet.flatten(tab) ?? {};
  const chosen: ViewStyle = StyleSheet.flatten(selected) ?? {};
  const {
    borderColor: _border,
    borderTopColor: _top,
    borderRightColor: _right,
    borderBottomColor: _bottom,
    borderLeftColor: _left,
    backgroundColor: _background,
    boxShadow: _shadow,
    ...size
  } = chosen;
  const pick = (from: ViewStyle, keys: readonly (keyof ViewStyle)[]) =>
    Object.fromEntries(
      keys
        .filter((key) => from[key] !== undefined)
        .map((key) => [key, from[key]]),
    );
  return {
    paint: pick(chosen, paintKeys),
    rest: {
      ...size,
      borderColor: "transparent",
      ...pick(plain, [...borderColors, "backgroundColor", "boxShadow"]),
    },
  };
};

/** Underlined tabs for sibling sections of one record or page. */
export const Tabs = <Value extends string>({
  items,
  value,
  onValueChange,
  "aria-label": ariaLabel,
  styles: slotStyles,
  style,
}: TabsProps<Value>) => {
  const styles = useStyles();
  const slot = useSlots("Tabs", slotStyles);
  const { density } = useTheme();
  const { touch } = useResponsive();
  const values = items.map((item) => item.value);
  const rovingProps = useRovingFocus(values, value, onValueChange);
  const { frame, top, height, onItemLayout } = useSlidingIndicator(
    values,
    value,
  );
  const base = [styles.tab, { height: getControlHeight("md", touch, density) }];
  const plainStyle = slot("tab", base);
  const selectedStyle = slot(
    ["tab", "tabSelected"],
    [...base, styles.tabSelected],
  );
  const { paint, rest } = splitSelected(plainStyle, selectedStyle);
  return (
    <View style={slot("root", styles.frame, style)}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View role="tablist" aria-label={ariaLabel} style={styles.list}>
          {frame && (
            <Animated.View
              testID="tabs-indicator"
              style={[
                slot("indicator", [styles.indicator, paint]),
                { ...frame, top, height },
              ]}
            />
          )}
          {items.map((item) => (
            <Tab
              key={item.value}
              {...rovingProps(item.value)}
              item={item}
              slot={slot}
              selected={item.value === value}
              // Until the mark has a place, the tab wears its own look.
              frameStyle={
                item.value !== value ? plainStyle : frame ? rest : selectedStyle
              }
              onPress={() => onValueChange(item.value)}
              onLayout={(layout) => onItemLayout(item.value, layout)}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const Tab = <Value extends string>({
  item,
  slot,
  selected,
  frameStyle,
  onPress,
  onLayout,
  ...roving
}: {
  slot: SlotResolver<"Tabs">;
  item: TabItem<Value>;
  selected: boolean;
  frameStyle: StyleProp<ViewStyle>;
  onPress: () => void;
  onLayout: (layout: LayoutRectangle) => void;
  ref: (node: ViewInstance | null) => void;
  tabIndex: 0 | -1;
}) => {
  const { colors } = useTheme();
  const { label, count, badge } = item;
  const badgeValue = badge === "" ? undefined : badge;
  const extra = badgeValue ?? count;
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const transition = useCssTransition("color");
  const labelStyle = slot(
    ["label", selected && "labelSelected"],
    [
      transition,
      { color: selected || hovered ? colors.text : colors.textMuted },
    ],
  );
  return (
    <Pressable
      {...interactionProps}
      {...roving}
      role="tab"
      aria-label={badgeValue === undefined ? label : `${label}, ${badgeValue}`}
      aria-selected={selected}
      onPress={onPress}
      onLayout={(event) => onLayout(event.nativeEvent.layout)}
      style={[frameStyle, focusRing]}
    >
      <Text variant="label" style={labelStyle}>
        {label}
      </Text>
      {extra !== undefined && (
        <Text variant="caption" tone="subtle" tabular style={slot("count")}>
          {extra}
        </Text>
      )}
    </Pressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => ({
    frame: {
      alignSelf: "stretch",
      borderBottomColor: colors.border,
      borderBottomWidth: borders.width,
    },
    list: { flexDirection: "row", gap: spacing.xs },
    indicator: { position: "absolute" },
    tab: {
      alignItems: "center",
      borderBottomColor: "transparent",
      borderBottomWidth: borders.strongWidth,
      borderRadius: radii.sm,
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      flexDirection: "row",
      gap: 6,
      paddingHorizontal: getDensityScale(density).space(spacing.sm),
    },
    tabSelected: { borderBottomColor: colors.accent },
  }),
);
