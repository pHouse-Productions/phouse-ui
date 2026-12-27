import { useRef } from "react";
import { Animated, Pressable, View, type ViewInstance } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useCssTransition, useToggleValue } from "../platform/useMotion";
import { useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getControlHeight, textSize } from "../tokens/scales";
import { Field, type FieldProps } from "./Field";
import { Text } from "./Text";

export type RadioOption<Value extends string = string> = {
  value: Value;
  label: string;
  description?: string;
  disabled?: boolean;
  testID?: string;
};

export type RadioGroupProps<Value extends string = string> =
  SlotProps<"RadioGroup"> &
    FieldProps & {
      options: readonly RadioOption<Value>[];
      value?: Value | null;
      onValueChange?: (value: Value) => void;
      onChange?: (value: Value) => void;
      orientation?: "vertical" | "horizontal";
      disabled?: boolean;
      "aria-label"?: string;
      testID?: string;
    };

/** Single-choice list with roving keyboard navigation. */
export const RadioGroup = <Value extends string = string>({
  options,
  value = null,
  onValueChange,
  onChange,
  orientation = "vertical",
  disabled = false,
  label,
  helperText,
  error,
  required,
  "aria-label": ariaLabel,
  testID,
  styles: slotStyles,
  style,
}: RadioGroupProps<Value>) => {
  const styles = useStyles();
  const slot = useSlots("RadioGroup", slotStyles);
  const refs = useRef(new Map<Value, ViewInstance>());
  const enabled = options.filter((o) => !disabled && !o.disabled);
  const tabStop = enabled.some((o) => o.value === value)
    ? value
    : enabled[0]?.value;
  const select = (next: Value) => {
    onValueChange?.(next);
    onChange?.(next);
  };
  const move = (current: Value, key: string) => {
    const i = enabled.findIndex((o) => o.value === current);
    const last = enabled.length - 1;
    const map: Record<string, number> = {
      ArrowDown: i === last ? 0 : i + 1,
      ArrowRight: i === last ? 0 : i + 1,
      ArrowUp: i === 0 ? last : i - 1,
      ArrowLeft: i === 0 ? last : i - 1,
      Home: 0,
      End: last,
    };
    const next = i === -1 ? undefined : enabled[map[key] ?? -1];
    if (!next) return false;
    select(next.value);
    refs.current.get(next.value)?.focus();
    return true;
  };
  return (
    <Field
      label={label}
      helperText={helperText}
      error={error}
      required={required}
      slots={{
        root: slot("root", undefined, style),
        label: slot("label"),
        message: slot("message"),
      }}
    >
      <View
        role="radiogroup"
        aria-label={ariaLabel ?? label}
        aria-invalid={Boolean(error) || undefined}
        aria-disabled={disabled || undefined}
        testID={testID}
        style={slot(
          "group",
          orientation === "horizontal" ? styles.row : styles.col,
        )}
      >
        {options.map((opt) => (
          <RadioItem
            key={opt.value}
            option={opt}
            selected={opt.value === value}
            disabled={disabled || Boolean(opt.disabled)}
            isTabStop={opt.value === tabStop}
            slot={slot}
            onSelect={() => {
              if (!disabled && !opt.disabled) select(opt.value);
            }}
            onMove={(key) => move(opt.value, key)}
            attach={(n) => {
              if (n) refs.current.set(opt.value, n);
              else refs.current.delete(opt.value);
            }}
          />
        ))}
      </View>
    </Field>
  );
};

const RadioItem = <Value extends string>(p: {
  option: RadioOption<Value>;
  selected: boolean;
  disabled: boolean;
  isTabStop: boolean;
  slot: SlotResolver<"RadioGroup">;
  onSelect: () => void;
  onMove: (key: string) => boolean;
  attach: (node: ViewInstance | null) => void;
}) => {
  const {
    option,
    selected,
    disabled,
    isTabStop,
    slot,
    onSelect,
    onMove,
    attach,
  } = p;
  const { colors, density, typeScale } = useTheme();
  const styles = useStyles();
  const { touch } = useResponsive();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const dot = useToggleValue(selected, { duration: "fast", easing: "enter" });
  const pad = Math.max(
    0,
    (getControlHeight("sm", touch, density) - typeScale.body.lineHeight) / 2,
  );
  return (
    <Pressable
      {...interactionProps}
      {...webProps({
        onKeyDown: (e) => {
          if (disabled) return;
          if (e.key === " ") {
            e.preventDefault();
            onSelect();
          } else if (onMove(e.key)) e.preventDefault();
        },
      })}
      ref={attach}
      role="radio"
      aria-label={option.label}
      aria-checked={selected}
      aria-disabled={disabled || undefined}
      accessibilityHint={option.description}
      disabled={disabled}
      tabIndex={isTabStop ? 0 : -1}
      onPress={onSelect}
      testID={option.testID}
      style={slot(
        ["option", selected && "optionSelected", disabled && "optionDisabled"],
        [styles.option, { paddingVertical: pad }, useFocusRing(focusVisible)],
      )}
    >
      <View
        style={slot(
          ["indicator", selected && "indicatorSelected"],
          [
            styles.indicator,
            useCssTransition("border-color, background-color"),
            hovered && !disabled && { borderColor: colors.accent },
            selected && styles.selected,
            disabled && styles.disabled,
          ],
        )}
      >
        <Animated.View
          style={[
            slot("dot", [styles.dot, disabled && styles.dotOff]),
            { opacity: dot, transform: [{ scale: dot }] },
          ]}
        />
      </View>
      <View style={styles.text}>
        <Text
          tone={disabled ? "subtle" : "default"}
          style={slot("optionLabel", styles.optLabel)}
        >
          {option.label}
        </Text>
        {option.description && (
          <Text
            variant="label"
            tone="subtle"
            style={slot("optionDescription", styles.optDesc)}
          >
            {option.description}
          </Text>
        )}
      </View>
    </Pressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, radii, spacing, typography }) => ({
    col: { alignItems: "stretch", gap: spacing.xs },
    row: {
      alignItems: "flex-start",
      columnGap: spacing.lg,
      flexDirection: "row",
      flexWrap: "wrap",
      rowGap: spacing.xs,
    },
    option: {
      alignItems: "flex-start",
      borderRadius: radii.md,
      flexDirection: "row",
      gap: spacing.md,
    },
    indicator: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderColor: colors.controlBorder,
      borderRadius: radii.full,
      borderWidth: Math.max(1.5, borders.width),
      height: 20,
      justifyContent: "center",
      marginTop: (typography.body.lineHeight - 20) / 2,
      width: 20,
    },
    selected: { borderColor: colors.accent },
    disabled: {
      backgroundColor: colors.surfaceSubtle,
      borderColor: colors.borderStrong,
    },
    dot: {
      backgroundColor: colors.accent,
      borderRadius: radii.full,
      height: 10,
      width: 10,
    },
    dotOff: { backgroundColor: colors.textSubtle },
    text: { flexShrink: 1, gap: spacing.xxs },
    optLabel: textSize(typography.control),
    optDesc: { fontWeight: "400" },
  }),
);
