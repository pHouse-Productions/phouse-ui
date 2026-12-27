import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import {
  Platform,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from "react-native";
import { useDomEvent } from "../platform/useDomEvent";
import { useResponsive } from "../platform/useResponsive";
import { noOutline, toElement, webProps, webStyle } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getControlHeight } from "../tokens/scales";
import { Field } from "./Field";
import { digitsOf, readCode, removeDigit } from "./otpModel";
import { Text } from "./Text";

export type OtpInputProps = SlotProps<"OtpInput"> & {
  /** Number of digits. Defaults to 6. */
  length?: number;
  /**
   * The shortest whole code, when some codes are shorter than `length`. Enter then runs
   * `onComplete` from this many digits. Nothing can tell when a shorter code is done, so
   * also show a button. Defaults to `length`.
   */
  minLength?: number;
  /** The digits so far, without spaces. */
  value: string;
  onValueChange: (value: string) => void;
  /**
   * Runs once when the last digit arrives. The same code does not run it again
   * until the field has been empty.
   */
  onComplete?: (code: string) => void;
  label?: string;
  helperText?: string;
  /** Marks the boxes red. An `error` does this too. */
  invalid?: boolean;
  error?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Names the field when there is no `label`. */
  "aria-label"?: string;
  testID?: string;
  ref?: Ref<TextInputInstance>;
};

const toTextField = (node: unknown): HTMLInputElement | null => {
  const element = toElement(node);
  return element && typeof HTMLInputElement !== "undefined"
    ? element instanceof HTMLInputElement
      ? element
      : null
    : null;
};
const isAllSelected = ({
  selectionStart,
  selectionEnd,
  value,
}: HTMLInputElement) =>
  value.length > 1 && selectionStart === 0 && selectionEnd === value.length;

/**
 * Boxes for an emailed or texted code. One real text field lies over them, so the
 * phone can fill in the whole code, and paste works everywhere.
 */
export const OtpInput = ({
  length = 6,
  minLength = length,
  value,
  onValueChange,
  onComplete,
  label,
  helperText,
  error,
  invalid = Boolean(error),
  disabled = false,
  autoFocus = false,
  "aria-label": ariaLabel = label ?? "Verification code",
  testID,
  styles: slotStyles,
  style,
  ref,
}: OtpInputProps) => {
  const styles = useStyles();
  const slot = useSlots("OtpInput", slotStyles);
  // The boxes look like the theme's other fields.
  const inputSlot = useSlots("Input", undefined);
  const { density } = useTheme();
  const { touch } = useResponsive();
  const messageId = useId();
  const inputRef = useRef<TextInputInstance>(null);
  useImperativeHandle<TextInputInstance | null, TextInputInstance | null>(
    ref,
    () => inputRef.current,
  );
  const [focused, setFocused] = useState(false);
  /** The box the next key goes to. */
  const [position, setPosition] = useState(value.length);
  const latest = useRef(value);
  const completed = useRef<string | null>(null);
  useEffect(() => {
    latest.current = value;
    if (value === "") completed.current = null;
  });

  const active = Math.min(position, value.length, length - 1);
  // Selects the digit in a filled box, so the next key replaces it.
  useEffect(() => {
    const field = toTextField(inputRef.current);
    if (!field || !focused) return;
    field.setSelectionRange(
      active,
      active < value.length ? active + 1 : active,
    );
  }, [active, value, focused]);

  const change = (next: string, nextPosition: number) => {
    setPosition(Math.max(0, nextPosition));
    if (next === latest.current) return;
    latest.current = next;
    onValueChange(next);
    // Typing over a full code is complete only at the last box.
    if (next.length < length || nextPosition < length) return;
    if (completed.current === next) return;
    completed.current = next;
    onComplete?.(next);
  };
  /** For a code shorter than the boxes, which no last digit can complete. */
  const submitShort = () => {
    if (minLength >= length || value.length < minLength) return;
    completed.current = value;
    onComplete?.(value);
  };
  const moveTo = (index: number) =>
    setPosition(Math.max(0, Math.min(index, value.length)));

  useDomEvent(inputRef, "paste", (event) => {
    event.preventDefault();
    const code = digitsOf(event.clipboardData?.getData("text") ?? "");
    if (code === "" || disabled) return;
    change(code.slice(0, length), code.length);
  });
  useDomEvent(inputRef, "keydown", (event) => {
    if (disabled || event.metaKey || event.ctrlKey || event.altKey) return;
    const field = toTextField(event.target);
    // After "select all" the browser's own delete and typing do the right thing.
    if (!field || isAllSelected(field)) return;
    const { key } = event;
    const filled = active < value.length;
    if (key === "ArrowLeft") moveTo(active - 1);
    else if (key === "ArrowRight") moveTo(active + 1);
    else if (key === "Home") moveTo(0);
    else if (key === "End") moveTo(value.length);
    else if (key === "Backspace")
      change(removeDigit(value, filled ? active : active - 1), active - 1);
    else if (filled && /^\d$/.test(key))
      change(
        value.slice(0, active) + key + value.slice(active + 1),
        active + 1,
      );
    else if (key === "Enter" && minLength < length) submitShort();
    else return;
    event.preventDefault();
  });
  // The invisible digits sit close together, so work out the box by position.
  useDomEvent(inputRef, "click", ({ target, clientX }) => {
    const box = toElement(target)?.getBoundingClientRect();
    if (box && box.width > 0)
      moveTo(Math.floor(((clientX - box.left) / box.width) * length));
  });

  return (
    <Field
      label={label}
      helperText={helperText}
      error={error}
      messageId={messageId}
      onLabelPress={disabled ? undefined : () => inputRef.current?.focus()}
      slots={{
        root: slot("root", undefined, style),
        label: slot("label"),
        message: slot("message"),
      }}
    >
      <View style={slot("group", styles.group)}>
        {Array.from({ length }, (_, index) => {
          const isActive = focused && !disabled && index === active;
          return (
            <View
              key={index}
              aria-hidden
              testID={isActive ? "otp-slot-active" : "otp-slot"}
              style={slot(
                [
                  "slot",
                  isActive && "slotActive",
                  invalid && "slotInvalid",
                  disabled && "slotDisabled",
                ],
                inputSlot(
                  [
                    "control",
                    isActive && "controlFocused",
                    invalid && "controlInvalid",
                    disabled && "controlDisabled",
                  ],
                  [
                    styles.slot,
                    { height: getControlHeight("lg", touch, density) },
                    isActive && styles.slotActive,
                    invalid && styles.slotInvalid,
                    disabled && styles.slotDisabled,
                  ],
                ),
              )}
            >
              <Text
                variant="section"
                tabular
                tone={disabled ? "subtle" : "default"}
                style={slot("digit", styles.digit)}
              >
                {value[index] ?? ""}
              </Text>
              {isActive && value[index] === undefined && (
                <View style={styles.caret} />
              )}
            </View>
          );
        })}
        <TextInput
          {...webProps({
            "aria-invalid": invalid,
            "aria-describedby": error || helperText ? messageId : undefined,
          })}
          ref={inputRef}
          testID={testID}
          aria-label={ariaLabel}
          value={value}
          onChangeText={(text) => {
            const next = readCode(text, latest.current, length);
            change(next, next.length);
          }}
          onFocus={() => {
            setFocused(true);
            setPosition(latest.current.length);
          }}
          onBlur={() => setFocused(false)}
          // A browser's Enter ends in the key handler above.
          onSubmitEditing={submitShort}
          editable={!disabled}
          autoFocus={autoFocus}
          inputMode="numeric"
          textContentType="oneTimeCode"
          autoComplete={Platform.OS === "android" ? "sms-otp" : "one-time-code"}
          autoCorrect={false}
          caretHidden
          selectionColor="transparent"
          style={styles.input}
        />
      </View>
    </Field>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  group: { flexDirection: "row", gap: spacing.sm, maxWidth: 420 },
  slot: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    borderWidth: borders.width,
    flex: 1,
    justifyContent: "center",
    minWidth: 0,
  },
  slotActive: {
    borderColor: colors.focusRing,
    boxShadow: `0px 0px 0px 1px ${colors.focusRing}`,
  },
  slotInvalid: { borderColor: colors.danger },
  slotDisabled: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.border,
  },
  digit: { letterSpacing: 0 },
  caret: {
    backgroundColor: colors.text,
    height: 20,
    position: "absolute",
    width: borders.width,
  },
  // Clear, not hidden: iOS ignores taps on a view with no opacity. A browser would
  // still color the selected digit, so there it is hidden.
  input: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "transparent",
    color: "transparent",
    fontSize: 16,
    padding: 0,
    ...noOutline,
    ...webStyle({ cursor: "text", opacity: 0 }),
  },
}));
