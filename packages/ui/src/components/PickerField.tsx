import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import X from "lucide-react-native/icons/x";
import { useId, useRef, type ReactNode } from "react";
import {
  Pressable,
  View,
  type PressableProps,
  type ViewInstance,
} from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { splitIconStyle, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getControlHeight, type ControlSize } from "../tokens/scales";
import { BottomSheet } from "./BottomSheet";
import { Chevron } from "./Chevron";
import { Field, type FieldProps } from "./Field";
import type { IconComponent } from "./icon";
import { IconButton } from "./IconButton";
import { PopoverPanel } from "./PopoverPanel";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";

/** What the date, time and range fields share with an app. */
export type PickerFieldProps = FieldProps & {
  /** Names the control when no visible label is shown. */
  "aria-label"?: string;
  placeholder?: string;
  /** Adds a button that empties the field. */
  clearable?: boolean;
  disabled?: boolean;
  /** Marks the field without a message. `error` does it too. */
  invalid?: boolean;
  size?: ControlSize;
  /** Runs when the picker closes, with or without a new value. */
  onClose?: () => void;
  testID?: string;
};

/** The slots every picker has. Any picker's own `slot` function fits here. */
export type PickerSlotResolver = SlotResolver<"DateField">;

type Step = { label: string; disabled: boolean; onPress: () => void };

/**
 * The frame of a field that opens a picker: a popover on wide screens, a bottom
 * sheet on phones. The clear button sits beside the pressable value, because a
 * button cannot hold another one.
 */
export const PickerField = ({
  field: {
    label,
    helperText,
    error,
    required,
    "aria-label": ariaLabel,
    placeholder = "Select",
    disabled = false,
    invalid = false,
    size = "md",
    testID,
  },
  icon,
  text,
  spokenText = text ?? "none selected",
  chips,
  isOpen,
  onClose,
  triggerProps,
  onClear,
  previous,
  next,
  slot,
  style,
  panelSize,
  measureKey,
  scrollable = true,
  footer,
  children,
}: {
  field: PickerFieldProps;
  icon?: IconComponent;
  /** The value in words, or null when there is none. */
  text: string | null;
  /** The value for screen readers, when chips show it instead of `text`. */
  spokenText?: string;
  /** Removable values before the text. The box grows to fit them. */
  chips?: ReactNode;
  isOpen: boolean;
  onClose: () => void;
  triggerProps: PressableProps;
  /** Shows the clear button. */
  onClear?: () => void;
  previous?: Step;
  next?: Step;
  slot: PickerSlotResolver;
  style: Parameters<PickerSlotResolver>[2];
  panelSize?: { minWidth?: number; maxHeight?: number };
  /** Changes when the chips do, so the panel follows a growing field. */
  measureKey?: string;
  /** Set false when the content brings its own scrolling list. */
  scrollable?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const { isWide, touch } = useResponsive();
  const messageId = useId();
  const anchor = useRef<ViewInstance>(null);
  const triggerRef = useRef<ViewInstance>(null);
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const hasError = Boolean(error) || invalid;
  const name = ariaLabel ?? label ?? placeholder;
  const height = getControlHeight(size, touch, density);
  const stepButton = (step: Step, direction: IconComponent) => (
    <IconButton
      icon={direction}
      variant="outline"
      size={size}
      aria-label={step.label}
      disabled={disabled || step.disabled}
      onPress={step.onPress}
    />
  );
  const valueStyle = slot(
    ["value", text === null && "placeholder", disabled && "valueDisabled"],
    [styles.value, touch && styles.valueTouch],
  );

  return (
    <Field
      label={label}
      helperText={helperText}
      error={error}
      required={required}
      messageId={messageId}
      slots={{
        root: slot("root", undefined, style),
        label: slot("label"),
        message: slot("message"),
      }}
    >
      <View style={styles.row}>
        {previous && stepButton(previous, ChevronLeft)}
        <View
          ref={anchor}
          style={slot(
            [
              "trigger",
              isOpen && "triggerOpen",
              hasError && "triggerInvalid",
              disabled && "triggerDisabled",
            ],
            [
              styles.frame,
              { minHeight: height },
              hovered && !disabled && styles.frameHovered,
              isOpen && styles.frameOpen,
              hasError && styles.frameInvalid,
              disabled && styles.frameDisabled,
              focusRing,
            ],
          )}
        >
          {chips}
          <Pressable
            {...interactionProps}
            {...triggerProps}
            {...webProps({
              "aria-activedescendant": undefined, // Focus moves into the panel.
              "aria-invalid": hasError || undefined,
              "aria-describedby": error || helperText ? messageId : undefined,
            })}
            ref={triggerRef}
            role="button"
            aria-label={`${name}: ${spokenText}`}
            disabled={disabled}
            testID={testID}
            style={[styles.trigger, { minHeight: height - 4 }]}
          >
            {icon && (
              <SlotIcon
                icon={icon}
                size={16}
                color={colors.textSubtle}
                style={slot("icon")}
              />
            )}
            <Text
              variant="control"
              tabular
              numberOfLines={1}
              tone={text === null || disabled ? "subtle" : "default"}
              style={valueStyle}
            >
              {text ?? placeholder}
            </Text>
            {!onClear && (
              <Chevron
                open={isOpen}
                size={16}
                color={colors.textSubtle}
                style={slot("chevron")}
              />
            )}
          </Pressable>
          {onClear && !disabled && (
            <ClearButton
              label={`Clear ${name.toLowerCase()}`}
              width={touch ? 44 : 28}
              slot={slot}
              onPress={() => {
                onClear();
                // This button goes away, so keep the keyboard's place.
                triggerRef.current?.focus();
              }}
            />
          )}
        </View>
        {next && stepButton(next, ChevronRight)}
      </View>
      {isWide ? (
        <PopoverPanel
          visible={isOpen}
          onClose={onClose}
          name={name}
          anchor={anchor}
          size={panelSize}
          measureKey={measureKey}
          slot={(base) => slot("popover", base)}
          testID="picker-popover"
        >
          {children}
        </PopoverPanel>
      ) : (
        <BottomSheet
          visible={isOpen}
          onClose={onClose}
          title={label ?? name}
          scrollable={scrollable}
          footer={footer}
        >
          {children}
        </BottomSheet>
      )}
    </Field>
  );
};

const ClearButton = ({
  label,
  width,
  slot,
  onPress,
}: {
  label: string;
  width: number;
  slot: PickerSlotResolver;
  onPress: () => void;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const { frame, color } = splitIconStyle(
    slot("clearButton", [styles.clear, { width }, focusRing]),
    hovered ? colors.text : colors.textSubtle,
  );
  return (
    <Pressable
      {...interactionProps}
      role="button"
      aria-label={label}
      onPress={onPress}
      style={frame}
    >
      <X size={16} color={color} strokeWidth={2} />
    </Pressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => ({
    row: { alignItems: "flex-start", flexDirection: "row", gap: spacing.xs },
    frame: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderColor: colors.borderStrong,
      borderRadius: radii.md,
      borderWidth: borders.width,
      columnGap: spacing.xs,
      flex: 1,
      flexDirection: "row",
      flexWrap: "wrap",
      minWidth: 0,
      paddingHorizontal: getDensityScale(density).space(spacing.md),
    },
    frameHovered: { borderColor: colors.controlBorder },
    frameOpen: { borderColor: colors.focusRing },
    frameInvalid: { borderColor: colors.danger },
    frameDisabled: {
      backgroundColor: colors.surfaceSubtle,
      borderColor: colors.border,
    },
    trigger: {
      alignItems: "center",
      flex: 1,
      flexDirection: "row",
      gap: spacing.sm,
      minWidth: 80,
      outlineWidth: 0,
    },
    value: { flex: 1 },
    valueTouch: { fontSize: Math.max(16, typography.control.fontSize) },
    clear: {
      alignItems: "center",
      alignSelf: "stretch",
      borderRadius: radii.sm,
      justifyContent: "center",
      marginRight: -spacing.sm,
    },
  }),
);
