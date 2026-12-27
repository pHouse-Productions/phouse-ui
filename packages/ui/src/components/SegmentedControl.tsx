import {
  Animated,
  Pressable,
  View,
  type LayoutRectangle,
  type ViewInstance,
} from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useCssTransition } from "../platform/useMotion";
import { useResponsive } from "../platform/useResponsive";
import {
  splitIconStyle,
  useSlots,
  type SlotProps,
  type SlotResolver,
} from "../theme/slots";
import { getShadowStyle } from "../theme/shadowStyle";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getControlHeight } from "../tokens/scales";
import type { IconComponent } from "./icon";
import { Text } from "./Text";
import { useRovingFocus } from "./useRovingFocus";
import { useSlidingIndicator } from "./useSlidingIndicator";

export type SegmentOption<Value extends string> = {
  value: Value;
  label: string;
  icon?: IconComponent;
};

export type SegmentedControlProps<Value extends string> =
  SlotProps<"SegmentedControl"> & {
    options: readonly SegmentOption<Value>[];
    value: Value;
    onValueChange: (value: Value) => void;
    "aria-label": string;
    size?: "sm" | "md" | "toolbar";
    /** Shows only the icons. The labels still name the segments. */
    iconOnly?: boolean;
    /** Splits the available width evenly between segments. */
    fullWidth?: boolean;
  };

const pillInset = 2;

/** Switches one view between two to five short, mutually exclusive options. */
export const SegmentedControl = <Value extends string>({
  options,
  value,
  onValueChange,
  "aria-label": ariaLabel,
  size = "md",
  fullWidth = false,
  iconOnly = false,
  styles: slotStyles,
  style,
}: SegmentedControlProps<Value>) => {
  const styles = useStyles();
  const slot = useSlots("SegmentedControl", slotStyles);
  const { density } = useTheme();
  const { touch } = useResponsive();
  const values = options.map((option) => option.value);
  const { frame, onItemLayout } = useSlidingIndicator(values, value);
  const rovingProps = useRovingFocus(values, value, onValueChange);

  return (
    <View style={styles.hug}>
      <View
        role="radiogroup"
        aria-label={ariaLabel}
        style={slot(
          "root",
          [
            styles.track,
            { height: getControlHeight(size, touch, density) },
            fullWidth && styles.fullWidth,
          ],
          style,
        )}
      >
        <View style={[styles.lane, fullWidth && styles.fullWidth]}>
          {frame && (
            <Animated.View
              style={[
                slot("indicator", styles.pill),
                {
                  left: frame.left,
                  width: Animated.subtract(frame.width, pillInset * 2),
                },
              ]}
            />
          )}
          {options.map((option) => (
            <Segment
              key={option.value}
              {...rovingProps(option.value)}
              option={option}
              slot={slot}
              selected={option.value === value}
              fullWidth={fullWidth}
              iconOnly={iconOnly}
              onPress={() => onValueChange(option.value)}
              onLayout={(layout) => onItemLayout(option.value, layout)}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

const Segment = <Value extends string>({
  option,
  slot,
  selected,
  fullWidth,
  iconOnly,
  onPress,
  onLayout,
  ...roving
}: {
  slot: SlotResolver<"SegmentedControl">;
  option: SegmentOption<Value>;
  selected: boolean;
  fullWidth: boolean;
  iconOnly: boolean;
  onPress: () => void;
  onLayout: (layout: LayoutRectangle) => void;
  ref: (node: ViewInstance | null) => void;
  tabIndex: 0 | -1;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const tone = selected || hovered ? colors.text : colors.textMuted;
  const transition = useCssTransition("color");
  const labelStyle = slot(
    ["label", selected && "labelSelected"],
    [transition, { color: tone }],
  );
  const { color } = splitIconStyle(labelStyle, tone);
  const Icon = option.icon;
  return (
    <Pressable
      {...interactionProps}
      {...roving}
      role="radio"
      aria-label={option.label}
      aria-checked={selected}
      onPress={onPress}
      onLayout={(event) => onLayout(event.nativeEvent.layout)}
      style={slot("segment", [
        styles.segment,
        fullWidth && styles.segmentFill,
        iconOnly && styles.segmentIcon,
        focusRing,
      ])}
    >
      {Icon && <Icon size={iconOnly ? 16 : 14} color={color} strokeWidth={2} />}
      {!(iconOnly && Icon) && (
        <Text variant="label" numberOfLines={1} style={labelStyle}>
          {option.label}
        </Text>
      )}
    </Pressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, scheme, shadows, radii, spacing }) => ({
    hug: { flexDirection: "row", maxWidth: "100%" },
    track: {
      backgroundColor: colors.surfaceSubtle,
      borderColor: colors.border,
      borderRadius: radii.md,
      borderWidth: borders.width,
      flexDirection: "row",
      maxWidth: "100%",
    },
    fullWidth: { flex: 1 },
    // Segments report positions inside this box, so no border shifts the pill.
    lane: { flexDirection: "row", maxWidth: "100%" },
    pill: {
      backgroundColor:
        scheme === "light" ? colors.surface : colors.surfacePressed,
      borderColor: colors.borderStrong,
      borderRadius: radii.sm,
      borderWidth: borders.width,
      bottom: pillInset,
      ...getShadowStyle(shadows.sm),
      marginLeft: pillInset,
      position: "absolute",
      top: pillInset,
    },
    segment: {
      alignItems: "center",
      borderRadius: radii.md,
      flexDirection: "row",
      flexShrink: 1,
      gap: 6,
      justifyContent: "center",
      minWidth: 44,
      paddingHorizontal: getDensityScale(density).space(spacing.md),
    },
    segmentIcon: { minWidth: 36, paddingHorizontal: spacing.sm },
    segmentFill: { flex: 1, paddingHorizontal: spacing.sm },
  }),
);
