import { useId } from "react";
import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useCssTransition } from "../platform/useMotion";
import { useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getControlHeight } from "../tokens/scales";
import { CheckMark } from "./CheckMark";
import { Text } from "./Text";

export type CheckboxProps = SlotProps<"Checkbox"> & {
  label: string;
  description?: string;
  /** Hides the label. Screen readers still say it. */
  hideLabel?: boolean;
  /** Help under the label, which screen readers say after it. */
  hint?: string;
  checked: boolean;
  /** Shows a dash for "some of them". A press still reports `!checked`. */
  indeterminate?: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  /** `danger` marks acknowledgements that unlock a destructive action. */
  tone?: "default" | "danger";
  testID?: string;
};

export const Checkbox = ({
  label,
  description,
  hideLabel = false,
  hint,
  checked,
  indeterminate = false,
  onCheckedChange,
  disabled = false,
  tone = "default",
  testID,
  styles: slotStyles,
  style,
}: CheckboxProps) => {
  const { colors, density, typeScale } = useTheme();
  const styles = useStyles();
  const slot = useSlots("Checkbox", slotStyles);
  const { touch } = useResponsive();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const hintId = useId();
  const height = getControlHeight("sm", touch, density);
  const hasText = !hideLabel || Boolean(description) || Boolean(hint);
  const toggle = () => onCheckedChange(!checked);
  const danger = tone === "danger";
  const fill = danger ? colors.danger : colors.accent;
  const ink = danger ? colors.onDanger : colors.onAccent;
  const mark = indeterminate ? "mixed" : checked;
  const filled = mark !== false;
  const transition = useCssTransition("background-color, border-color");
  const boxStyle = slot(
    ["box", filled && "boxChecked"],
    [
      styles.box,
      transition,
      hovered && { borderColor: fill },
      filled && { backgroundColor: fill, borderColor: fill },
      disabled && styles.boxDisabled,
    ],
  );
  return (
    <Pressable
      {...interactionProps}
      {...webProps({
        "aria-describedby": hint ? hintId : undefined,
        onKeyDown: (event) => {
          if (event.key !== " " || disabled) return;
          event.preventDefault();
          toggle();
        },
      })}
      role="checkbox"
      aria-label={label}
      aria-checked={mark}
      accessibilityHint={
        hint ? [description, hint].filter(Boolean).join(" ") : description
      }
      disabled={disabled}
      onPress={toggle}
      testID={testID}
      style={slot(
        "root",
        [
          styles.row,
          {
            paddingVertical: Math.max(
              0,
              (height - typeScale.body.lineHeight) / 2,
            ),
          },
          danger && styles.danger,
          !hasText && [styles.bare, { minWidth: height }],
          focusRing,
        ],
        style,
      )}
    >
      <View style={boxStyle}>
        <CheckMark
          checked={mark}
          color={disabled ? colors.textSubtle : ink}
          style={slot("icon")}
        />
      </View>
      {hasText && (
        <View style={styles.text}>
          {!hideLabel && (
            <Text
              tone={disabled ? "subtle" : "default"}
              style={slot("label", styles.label)}
            >
              {label}
            </Text>
          )}
          {Boolean(description) && (
            <Text
              variant="label"
              tone="subtle"
              style={slot("description", styles.description)}
            >
              {description}
            </Text>
          )}
          {Boolean(hint) && (
            <Text
              id={hintId}
              variant="caption"
              tone={disabled ? "subtle" : "muted"}
              style={slot("hint")}
            >
              {hint}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, radii, spacing, typography }) => ({
    row: {
      alignItems: "flex-start",
      alignSelf: "stretch",
      borderRadius: radii.md,
      flexDirection: "row",
      gap: spacing.md,
    },
    // Only the box is left, so the row hugs it, with room to hit it.
    bare: { alignSelf: "flex-start" },
    danger: {
      backgroundColor: colors.dangerSoft,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
    },
    box: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderColor: colors.controlBorder,
      borderRadius: radii.sm,
      // A little heavier than a frame, because the box is small.
      borderWidth: Math.max(1.5, borders.width),
      height: 20,
      justifyContent: "center",
      // Centers the box on the first line of the label.
      marginTop: (typography.body.lineHeight - 20) / 2,
      width: 20,
    },
    boxDisabled: {
      backgroundColor: colors.surfaceSubtle,
      borderColor: colors.borderStrong,
    },
    text: { flex: 1, gap: spacing.xxs },
    label: { fontSize: typography.control.fontSize },
    description: { fontWeight: "400" },
  }),
);
