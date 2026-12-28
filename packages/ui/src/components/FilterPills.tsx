import { View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getChipHeight } from "../tokens/scales";
import { ChipPressable, useChipRowInset } from "./ChipPressable";
import { ScrollRow } from "./ScrollRow";
import { Text } from "./Text";

export type FilterPillsProps<Value extends string> =
  SlotProps<"FilterPills"> & {
    "aria-label": string;
    options: readonly { value: Value; label: string; count?: number }[];
    /** The first pill, which clears the choice. `null` leaves it out. */
    allLabel?: string | null;
    /** Clicking the active pill clears the selection back to `null`. Defaults to false. */
    clearable?: boolean;
  } & (
      | {
          multiple?: false;
          /** `null` or `undefined` selects the leading "All" pill. */
          value: Value | null | undefined;
          onValueChange: (value: Value | null) => void;
        }
      | {
          /** Several pills at once. An empty list selects "All". */
          multiple: true;
          value: readonly Value[];
          onValueChange: (value: Value[]) => void;
        }
    );

/** One-tap filter row. Scrolls sideways when it runs out of room. */
export const FilterPills = <Value extends string>(
  props: FilterPillsProps<Value>,
) => {
  const {
    "aria-label": ariaLabel,
    options,
    allLabel = "All",
    clearable = false,
    styles: slotStyles,
    style,
  } = props;
  const styles = useStyles();
  const singleValue = !props.multiple ? (props.value ?? null) : null;
  const isSelected = (value: Value) =>
    props.multiple ? props.value.includes(value) : singleValue === value;
  const press = (value: Value) => {
    if (!props.multiple)
      props.onValueChange(clearable && singleValue === value ? null : value);
    else if (props.value.includes(value))
      props.onValueChange(props.value.filter((item) => item !== value));
    else props.onValueChange([...props.value, value]);
  };
  const slot = useSlots("FilterPills", slotStyles);
  const rowInset = useChipRowInset();
  return (
    <ScrollRow style={rowInset}>
      <View
        role="group"
        aria-label={ariaLabel}
        style={slot("root", styles.row, style)}
      >
        {allLabel !== null && (
          <Pill
            slot={slot}
            label={allLabel}
            selected={
              props.multiple ? props.value.length === 0 : singleValue === null
            }
            onPress={() =>
              props.multiple
                ? props.onValueChange([])
                : props.onValueChange(null)
            }
          />
        )}
        {options.map((option) => (
          <Pill
            key={option.value}
            slot={slot}
            label={option.label}
            count={option.count}
            selected={isSelected(option.value)}
            onPress={() => press(option.value)}
          />
        ))}
      </View>
    </ScrollRow>
  );
};

const Pill = ({
  slot,
  label,
  count,
  selected,
  onPress,
}: {
  slot: SlotResolver<"FilterPills">;
  label: string;
  count?: number;
  selected: boolean;
  onPress: () => void;
}) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const { touch } = useResponsive();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const pillStyle = slot(
    ["pill", selected && "pillSelected"],
    [
      styles.pill,
      { height: getChipHeight(touch, density) },
      hovered && styles.pillHovered,
      selected && styles.pillSelected,
      focusRing,
    ],
  );
  const labelStyle = slot(["label", selected && "labelSelected"], {
    color: selected ? colors.accentText : colors.textMuted,
  });
  return (
    <ChipPressable
      {...interactionProps}
      {...webProps({ "aria-pressed": selected })}
      role="button"
      aria-label={count === undefined ? label : `${label}, ${count}`}
      onPress={onPress}
      style={pillStyle}
    >
      <Text variant="label" style={labelStyle}>
        {label}
      </Text>
      {count !== undefined && (
        <Text
          variant="caption"
          tabular
          style={slot(["count", selected && "countSelected"], {
            color: selected ? colors.accentText : colors.textSubtle,
          })}
        >
          {count}
        </Text>
      )}
    </ChipPressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => ({
    row: { flexDirection: "row", gap: spacing.xs },
    pill: {
      alignItems: "center",
      borderColor: "transparent",
      borderRadius: radii.full,
      borderWidth: borders.width,
      flexDirection: "row",
      gap: 6,
      paddingHorizontal: getDensityScale(density).space(spacing.md),
    },
    pillHovered: { backgroundColor: colors.surfaceHover },
    pillSelected: {
      backgroundColor: colors.accentSoft,
      borderColor: colors.accentSoft,
    },
  }),
);
