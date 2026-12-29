import type { Ref } from "react";
import {
  Text as NativeText,
  type TextInstance,
  type TextProps as NativeTextProps,
} from "react-native";
import { applyFont, pickFace } from "../theme/fonts";
import { useTheme } from "../theme/ThemeProvider";
import type { TextVariant } from "../tokens/scales";
import type { ThemeColors } from "../tokens/theme";

export type TextTone =
  | "default"
  | "muted"
  | "subtle"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "inverse";

const toneColor = (colors: ThemeColors, tone: TextTone): string =>
  ({
    default: colors.text,
    muted: colors.textMuted,
    subtle: colors.textSubtle,
    accent: colors.accentText,
    success: colors.successText,
    warning: colors.warningText,
    danger: colors.dangerText,
    inverse: colors.textInverse,
  })[tone];

export type TextProps = NativeTextProps & {
  variant?: TextVariant;
  tone?: TextTone;
  /** Fixed-width digits for amounts, dates, counts and table columns. */
  tabular?: boolean;
  align?: "left" | "center" | "right";
  ref?: Ref<TextInstance>;
};

export const Text = ({
  variant = "body",
  tone = "default",
  tabular = false,
  align,
  style,
  ...props
}: TextProps) => {
  const { theme, colors, typeScale } = useTheme();
  const isHeading = variant === "display" || variant === "title";
  const usual = variant === "mono" ? "mono" : isHeading ? "heading" : "sans";
  const { face = usual, ...type } = typeScale[variant];
  return (
    <NativeText
      {...props}
      style={applyFont(
        theme,
        [
          type,
          { color: toneColor(colors, tone) },
          tabular && { fontVariant: ["tabular-nums"] },
          align && { textAlign: align },
          style,
        ],
        pickFace(theme, face, tabular),
      )}
    />
  );
};

const headingVariants = {
  1: "display",
  2: "title",
  3: "section",
  4: "label",
} as const;

export type HeadingProps = Omit<TextProps, "variant" | "role"> & {
  /** Document outline level. It also picks the default type style. */
  level?: 1 | 2 | 3 | 4;
  variant?: "display" | "title" | "section" | "label";
};

export const Heading = ({
  level = 2,
  variant,
  style,
  ...props
}: HeadingProps) => {
  // Small headings use the body face unless the theme names a heading face.
  const { heading } = useTheme().theme.fonts;
  return (
    <Text
      {...props}
      {...{ "aria-level": level }}
      role="heading"
      variant={variant ?? headingVariants[level]}
      style={[heading !== undefined && { fontFamily: "heading" }, style]}
    />
  );
};
