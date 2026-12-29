"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { Text as NativeText, } from "react-native";
import { applyFont, pickFace } from "../theme/fonts.js";
import { useTheme } from "../theme/ThemeProvider.js";
const toneColor = (colors, tone) => ({
    default: colors.text,
    muted: colors.textMuted,
    subtle: colors.textSubtle,
    accent: colors.accentText,
    success: colors.successText,
    warning: colors.warningText,
    danger: colors.dangerText,
    inverse: colors.textInverse,
})[tone];
export const Text = ({ variant = "body", tone = "default", tabular = false, align, style, ...props }) => {
    const { theme, colors, typeScale } = useTheme();
    const isHeading = variant === "display" || variant === "title";
    const usual = variant === "mono" ? "mono" : isHeading ? "heading" : "sans";
    const { face = usual, ...type } = typeScale[variant];
    return (_jsx(NativeText, { ...props, style: applyFont(theme, [
            type,
            { color: toneColor(colors, tone) },
            tabular && { fontVariant: ["tabular-nums"] },
            align && { textAlign: align },
            style,
        ], pickFace(theme, face, tabular)) }));
};
const headingVariants = {
    1: "display",
    2: "title",
    3: "section",
    4: "label",
};
export const Heading = ({ level = 2, variant, style, ...props }) => {
    // Small headings use the body face unless the theme names a heading face.
    const { heading } = useTheme().theme.fonts;
    return (_jsx(Text, { ...props, "aria-level": level, role: "heading", variant: variant ?? headingVariants[level], style: [heading !== undefined && { fontFamily: "heading" }, style] }));
};
