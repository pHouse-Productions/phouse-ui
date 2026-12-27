import X from "lucide-react-native/icons/x";
import type { StyleProp, TextStyle, ViewStyle } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { splitIconStyle } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getChipHeight } from "../tokens/scales";
import { ChipPressable } from "./ChipPressable";
import { Text } from "./Text";

/** A chosen value that goes away when pressed. */
export const RemovableChip = ({
  label,
  actionLabel,
  chipStyle,
  labelStyle,
  compact = false,
  disabled = false,
  onRemove,
}: {
  label: string;
  /** Says what a press removes. */
  actionLabel: string;
  /** Adds the owner's slot styles to the chip and to its words. */
  chipStyle: (base: StyleProp<ViewStyle>) => StyleProp<ViewStyle>;
  labelStyle: (base: StyleProp<TextStyle>) => StyleProp<TextStyle>;
  /** Fits inside a field with a mouse. Touch sizes stay the same. */
  compact?: boolean;
  disabled?: boolean;
  onRemove: () => void;
}) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const { touch } = useResponsive();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const height = getChipHeight(touch, density);
  const inkStyle = labelStyle([styles.chipLabel, { color: colors.accentText }]);
  return (
    <ChipPressable
      {...interactionProps}
      role="button"
      aria-label={actionLabel}
      disabled={disabled}
      onPress={onRemove}
      pressStyle={styles.press}
      style={chipStyle([
        styles.chip,
        { minHeight: compact && !touch ? Math.min(26, height) : height },
        hovered && styles.chipHovered,
        focusRing,
      ])}
    >
      <Text variant="label" numberOfLines={1} style={inkStyle}>
        {label}
      </Text>
      <X
        size={14}
        color={splitIconStyle(inkStyle, colors.accentText).color}
        strokeWidth={2}
      />
    </ChipPressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => ({
    press: { maxWidth: "100%" },
    chip: {
      alignItems: "center",
      backgroundColor: colors.accentSoft,
      borderColor: colors.accentSoft,
      borderRadius: radii.full,
      borderWidth: borders.width,
      flexDirection: "row",
      gap: 6,
      maxWidth: "100%",
      paddingHorizontal: getDensityScale(density).space(spacing.md),
    },
    chipHovered: { borderColor: colors.accentText },
    chipLabel: { flexShrink: 1 },
  }),
);
