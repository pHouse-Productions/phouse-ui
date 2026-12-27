import type { ThemeColors } from "../tokens/theme";

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "ghost" | "danger";

type ButtonState = { hovered: boolean; pressed: boolean; disabled: boolean };
type ButtonColors = { background: string; border: string; content: string };

export const getButtonColors = (
  colors: ThemeColors,
  variant: ButtonVariant,
  { hovered, pressed, disabled }: ButtonState,
): ButtonColors => {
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
        content: colors.text,
      };
    case "outline":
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
