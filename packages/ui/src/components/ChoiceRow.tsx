import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { useSlots } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { textSize } from "../tokens/scales";
import { CheckMark } from "./CheckMark";
import { Text } from "./Text";

/** One line to tick in a short list. It looks like an option of a filter. */
export const ChoiceRow = ({
  role,
  label,
  checked,
  disabled = false,
  onPress,
  testID,
}: {
  role: "checkbox" | "radio";
  label: string;
  checked: boolean;
  disabled?: boolean;
  onPress: () => void;
  testID?: string;
}) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const slot = useSlots("SearchableFilter", undefined, "Select");
  const { touch } = useResponsive();
  const { row } = getDensityScale(density);
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  return (
    <Pressable
      {...interactionProps}
      {...webProps({
        onKeyDown: (event) => {
          if (event.key !== " " || disabled) return;
          event.preventDefault();
          onPress();
        },
      })}
      role={role}
      aria-label={label}
      aria-checked={checked}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={slot("option", [
        styles.row,
        { minHeight: touch ? row.touch + 4 : row.pointer },
        hovered && !disabled && styles.hovered,
        focusRing,
      ])}
    >
      <View
        style={slot(
          ["checkbox", checked && "checkboxSelected"],
          [
            styles.box,
            role === "radio" && styles.round,
            checked && styles.boxChecked,
            disabled && styles.boxDisabled,
          ],
        )}
      >
        <CheckMark
          checked={checked}
          size={12}
          color={disabled ? colors.textSubtle : colors.onAccent}
          style={disabled ? undefined : slot("check")}
        />
      </View>
      <Text
        numberOfLines={1}
        tone={disabled ? "subtle" : "default"}
        style={slot("optionLabel", styles.label)}
      >
        {label}
      </Text>
    </Pressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, radii, spacing, typography }) => ({
    row: {
      alignItems: "center",
      borderRadius: radii.md,
      flexDirection: "row",
      gap: spacing.sm,
      paddingHorizontal: spacing.sm,
    },
    hovered: { backgroundColor: colors.surfaceHover },
    box: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderColor: colors.controlBorder,
      borderRadius: radii.sm,
      borderWidth: Math.max(1.5, borders.width),
      height: 18,
      justifyContent: "center",
      width: 18,
    },
    round: { borderRadius: radii.full },
    boxChecked: { backgroundColor: colors.accent, borderColor: colors.accent },
    boxDisabled: {
      backgroundColor: colors.surfaceSubtle,
      borderColor: colors.border,
    },
    label: { flex: 1, ...textSize(typography.control) },
  }),
);
