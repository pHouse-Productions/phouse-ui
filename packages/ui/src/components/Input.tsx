import X from "lucide-react-native/icons/x";
import {
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import {
  Pressable,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { useAutoGrow } from "../hooks/useAutoGrow";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, noOutline, webProps, webStyle } from "../platform/web";
import {
  splitIconStyle,
  useSlots,
  type SlotProps,
  type SlotResolver,
} from "../theme/slots";
import { applyFont, pickFace } from "../theme/fonts";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getControlHeight } from "../tokens/scales";
import { Field, type FieldProps } from "./Field";
import type { IconComponent } from "./icon";
import { SlotIcon } from "./SlotIcon";

type BaseInputProps = FieldProps &
  Omit<
    TextInputProps,
    "style" | "editable" | "multiline" | "onChangeText" | "value"
  > & {
    value: string;
    onChangeText: (value: string) => void;
    disabled?: boolean;
    ref?: Ref<TextInputInstance>;
  };

export type InputProps = BaseInputProps &
  SlotProps<"Input"> & {
    size?: "sm" | "md" | "toolbar";
    leftIcon?: IconComponent;
    leftSlot?: ReactNode;
    rightSlot?: ReactNode;
    clearable?: boolean;
    tabular?: boolean;
  };

export type TextAreaProps = BaseInputProps &
  SlotProps<"TextArea"> & {
    /** The lines it has room for. With `autoGrow`, when it is empty. Defaults to 4. */
    rows?: number;
    /** Gets taller with its text instead of scrolling. */
    autoGrow?: boolean;
    /** From this height in pixels it scrolls after all. */
    maxAutoGrowHeight?: number;
  };

export const Input = (props: InputProps) => (
  <TextControl {...props} component="Input" />
);

export const TextArea = ({ rows = 4, ...props }: TextAreaProps) => (
  <TextControl {...props} component="TextArea" minHeightRows={rows} />
);

const TextControl = ({
  label,
  helperText,
  error,
  required,
  value,
  onChangeText,
  onFocus,
  onBlur,
  disabled = false,
  size = "md",
  leftIcon,
  leftSlot,
  rightSlot,
  clearable = false,
  tabular = false,
  minHeightRows,
  autoGrow = false,
  maxAutoGrowHeight = Infinity,
  component,
  styles: slotStyles,
  style,
  ref,
  ...props
}: InputProps & {
  component: "Input" | "TextArea";
  minHeightRows?: number;
} & Pick<TextAreaProps, "autoGrow" | "maxAutoGrowHeight">) => {
  const { theme, borders, colors, density, spacing, typeScale } = useTheme();
  const styles = useStyles();
  const slot = useSlots(component, slotStyles);
  const { touch } = useResponsive();
  const messageId = useId();
  const inputRef = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  useImperativeHandle<TextInputInstance | null, TextInputInstance | null>(
    ref,
    () => inputRef.current,
  );

  const multiline = minHeightRows !== undefined;
  const height = getControlHeight(size, touch, density);
  // iOS Safari zooms the page when a focused field is smaller than 16px.
  const { fontSize, lineHeight } = typeScale.control;
  const inputSize = touch ? Math.max(16, fontSize) : fontSize;
  const face = pickFace(theme, typeScale.control.face ?? "sans", tabular);
  const edges = borders.width * 2;
  const minHeight = (minHeightRows ?? 0) * lineHeight + spacing.sm * 2 + edges;
  const grown = useAutoGrow({
    inputRef,
    enabled: autoGrow,
    text: value,
    lineHeight,
  });
  const maxInputHeight = maxAutoGrowHeight - edges;
  const growStyle = autoGrow && [
    {
      minHeight: Math.min(minHeight - edges, maxInputHeight),
      maxHeight: Number.isFinite(maxInputHeight) ? maxInputHeight : undefined,
    },
    grown.height !== null && { height: grown.height },
    webStyle({
      overflowY: (grown.height ?? 0) > maxInputHeight ? "auto" : "hidden",
    }),
  ];
  const focus = () => inputRef.current?.focus();

  return (
    <Field
      label={label}
      helperText={helperText}
      error={error}
      required={required}
      messageId={messageId}
      onLabelPress={disabled ? undefined : focus}
      slots={{
        root: slot("root", undefined, style),
        label: slot("label"),
        message: slot("message"),
      }}
    >
      <View
        onLayout={autoGrow ? grown.onLayout : undefined}
        style={slot(
          [
            "control",
            focused && "controlFocused",
            Boolean(error) && "controlInvalid",
            disabled && "controlDisabled",
          ],
          [
            styles.frame,
            multiline
              ? {
                  minHeight: autoGrow
                    ? Math.min(minHeight, maxAutoGrowHeight)
                    : minHeight,
                }
              : { height },
            focused && styles.focused,
            Boolean(error) && styles.invalid,
            Boolean(error) && focused && styles.invalidFocused,
            disabled && styles.disabled,
          ],
        )}
      >
        {leftIcon && (
          <SlotIcon
            icon={leftIcon}
            size={16}
            color={colors.textSubtle}
            style={slot("icon", styles.icon)}
          />
        )}
        {leftSlot}
        <TextInput
          {...props}
          {...webProps({
            "aria-invalid": Boolean(error),
            "aria-required": required,
            "aria-describedby": error || helperText ? messageId : undefined,
          })}
          ref={inputRef}
          aria-label={props["aria-label"] ?? label ?? props.placeholder}
          value={value}
          onChangeText={onChangeText}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          editable={!disabled}
          multiline={multiline}
          placeholderTextColor={colors.textSubtle}
          selectionColor={isWeb ? undefined : colors.accent}
          style={applyFont(
            theme,
            slot(
              ["input", disabled && "inputDisabled"],
              [
                styles.input,
                { fontSize: inputSize },
                tabular && { fontVariant: ["tabular-nums"] },
                multiline && [styles.multiline, { lineHeight }, growStyle],
                disabled && styles.disabledText,
              ],
            ),
            face,
          )}
        />
        {clearable && value.length > 0 && !disabled && (
          <ClearButton
            label={`Clear ${label ?? props["aria-label"] ?? "field"}`}
            width={touch ? 44 : 28}
            slot={slot}
            onPress={() => {
              onChangeText("");
              focus();
            }}
          />
        )}
        {rightSlot}
      </View>
    </Field>
  );
};

const ClearButton = ({
  slot,
  label,
  width,
  onPress,
}: {
  slot: SlotResolver<"Input" | "TextArea">;
  label: string;
  width: number;
  onPress: () => void;
}) => {
  const { colors, radii, spacing } = useTheme();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const style: ViewStyle = {
    alignItems: "center",
    alignSelf: "stretch",
    borderRadius: radii.sm,
    justifyContent: "center",
    marginRight: -spacing.sm,
    width,
  };
  const { frame, color } = splitIconStyle(
    slot("clearButton", [style, focusRing]),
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
  ({ borders, colors, density, radii, spacing }) => ({
    frame: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderColor: colors.borderStrong,
      borderRadius: radii.md,
      borderWidth: borders.width,
      flexDirection: "row",
      gap: spacing.sm,
      paddingHorizontal: getDensityScale(density).space(spacing.md),
    },
    focused: {
      borderColor: colors.focusRing,
      boxShadow: `0px 0px 0px 1px ${colors.focusRing}`,
    },
    invalid: { borderColor: colors.danger },
    invalidFocused: { boxShadow: `0px 0px 0px 1px ${colors.danger}` },
    disabled: {
      backgroundColor: colors.surfaceSubtle,
      borderColor: colors.border,
    },
    icon: { flexShrink: 0 },
    input: {
      alignSelf: "stretch",
      color: colors.text,
      flex: 1,
      minWidth: 0,
      ...noOutline,
      padding: 0,
    },
    multiline: {
      paddingVertical: spacing.sm,
      textAlignVertical: "top",
    },
    disabledText: { color: colors.textSubtle },
  }),
);
