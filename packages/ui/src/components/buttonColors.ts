import type { ThemeColors } from "../tokens/theme";

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "ghost" | "danger";

/** `danger` turns a quiet button red, such as an outlined "Delete". */
export type ButtonTone = "default" | "danger";

type ButtonState = { hovered: boolean; pressed: boolean; disabled: boolean };
type ButtonColors = { background: string; border: string; content: string };

export const getButtonColors = (
  colors: ThemeColors,
  look: ButtonVariant,
  { hovered, pressed, disabled }: ButtonState,
  tone: ButtonTone = "default",
): ButtonColors => {
  const isDanger = tone === "danger";
  // The filled one already has a red version.
  const variant = isDanger && look === "primary" ? "danger" : look;
  if (disabled) {
    const filled = variant !== "ghost" && variant !== "outline";
    return {
      background: filled ? colors.surfaceSubtle : "transparent",
      border: variant === "ghost" ? "transparent" : colors.border,
      content: colors.textSubtle,
    };
  }
  const pick = (rest: string, hover: string, press: string) =>
    pressed ? press : hovered ? hover : rest;
  switch (variant) {
    case "primary": {
      const fill = pick(
        colors.accent,
        colors.accentHover,
        colors.accentPressed,
      );
      return { background: fill, border: fill, content: colors.onAccent };
    }
    case "danger": {
      const fill = pick(
        colors.danger,
        colors.dangerHover,
        colors.dangerPressed,
      );
      return { background: fill, border: fill, content: colors.onDanger };
    }
    case "secondary":
      return {
        background: pick(
          colors.surfaceSubtle,
          colors.surfaceHover,
          colors.surfacePressed,
        ),
        border: colors.border,
        content: isDanger ? colors.dangerText : colors.text,
      };
    case "outline":
      if (isDanger)
        return {
          background: pick(
            colors.surface,
            colors.dangerSoft,
            colors.dangerSoft,
          ),
          border: colors.danger,
          content: colors.dangerText,
        };
      return {
        background: pick(
          colors.surface,
          colors.surfaceSubtle,
          colors.surfacePressed,
        ),
        border: colors.borderStrong,
        content: colors.text,
      };
    case "ghost":
      if (isDanger)
        return {
          background: pick("transparent", colors.dangerSoft, colors.dangerSoft),
          border: "transparent",
          content: colors.dangerText,
        };
      return {
        background: pick(
          "transparent",
          colors.surfaceHover,
          colors.surfacePressed,
        ),
        border: "transparent",
        content: colors.text,
      };
  }
};
