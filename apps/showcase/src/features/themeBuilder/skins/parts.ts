import type { ThemeComponentStyles } from "@phouse/ui/tokens/componentSlots";
import type { TextStyle, ViewStyle } from "react-native";

const mergeSlots = (
  base: Readonly<Record<string, object>> = {},
  next: Readonly<Record<string, object>>,
) => ({
  ...base,
  ...Object.fromEntries(
    Object.entries(next)
      .filter(([, style]) => style)
      .map(([slot, style]) => [slot, { ...base[slot], ...style }]),
  ),
});

/** Puts component styles together, slot by slot. Later parts win. */
export const combine = (
  ...parts: readonly ThemeComponentStyles[]
): ThemeComponentStyles => {
  const all = new Map<string, Record<string, object>>();
  for (const part of parts)
    for (const [name, slots] of Object.entries(part))
      all.set(name, mergeSlots(all.get(name), slots as Record<string, object>));
  return Object.fromEntries(all);
};

/** One look for text fields, text areas and selects. */
export const fields = ({
  box,
  focused,
  invalid,
  disabled,
  label,
  text,
  quietText,
}: {
  box: ViewStyle;
  focused?: ViewStyle;
  invalid?: ViewStyle;
  disabled?: ViewStyle;
  label?: TextStyle;
  text?: TextStyle;
  /** Placeholders and disabled values, when `text` sets a color. */
  quietText?: TextStyle;
}): ThemeComponentStyles => {
  const input = {
    ...(label && { label }),
    control: box,
    ...(focused && { controlFocused: focused }),
    ...(invalid && { controlInvalid: invalid }),
    ...(disabled && { controlDisabled: disabled }),
    ...(text && { input: text }),
    ...(quietText && { inputDisabled: quietText }),
  };
  return {
    Input: input,
    TextArea: input,
    Select: {
      ...(label && { label }),
      trigger: box,
      ...(focused && { triggerOpen: focused }),
      ...(invalid && { triggerInvalid: invalid }),
      ...(disabled && { triggerDisabled: disabled }),
      ...(text && { value: text }),
      ...(quietText && { placeholder: quietText, valueDisabled: quietText }),
    },
  };
};

type ButtonLook = Partial<
  Record<
    | "root"
    | "primary"
    | "secondary"
    | "outline"
    | "ghost"
    | "danger"
    | "hovered"
    | "pressed"
    | "disabled",
    ViewStyle
  >
>;

/** One look for text buttons and icon buttons. */
export const buttons = (
  look: ButtonLook,
  label?: TextStyle,
): ThemeComponentStyles => ({
  Button: { ...look, ...(label && { label }) },
  IconButton: look,
});

/** One frame for everything that holds content on the page. */
export const panels = (frame: ViewStyle): ThemeComponentStyles => ({
  AiChatPanel: { root: frame },
  Card: { default: frame },
  HitlActionCard: { root: frame },
  RecordTable: { surface: frame },
});

/** Open cards have no sides, so their content lines up with the page. */
export const openCards: ThemeComponentStyles = {
  Card: {
    header: { paddingHorizontal: 0 },
    content: { paddingHorizontal: 0 },
    footer: { paddingHorizontal: 0 },
  },
};

/** One frame for everything that floats. */
export const overlays = (frame: ViewStyle): ThemeComponentStyles => ({
  Dialog: { root: frame },
  FilterBar: { popover: frame },
  RecordDetailView: { menu: frame },
  Select: { popover: frame },
  Toast: { root: frame },
});
