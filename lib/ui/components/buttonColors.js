"use client";
export const getButtonColors = (colors, variant, { hovered, pressed, disabled }) => {
    if (disabled) {
        const filled = variant !== "ghost" && variant !== "outline";
        return {
            background: filled ? colors.surfaceSubtle : "transparent",
            border: variant === "ghost" ? "transparent" : colors.border,
            content: colors.textSubtle,
        };
    }
    const pick = (rest, hover, press) => pressed ? press : hovered ? hover : rest;
    switch (variant) {
        case "primary": {
            const fill = pick(colors.accent, colors.accentHover, colors.accentPressed);
            return { background: fill, border: fill, content: colors.onAccent };
        }
        case "danger": {
            const fill = pick(colors.danger, colors.dangerHover, colors.dangerPressed);
            return { background: fill, border: fill, content: colors.onDanger };
        }
        case "secondary":
            return {
                background: pick(colors.surfaceSubtle, colors.surfaceHover, colors.surfacePressed),
                border: colors.border,
                content: colors.text,
            };
        case "outline":
            return {
                background: pick(colors.surface, colors.surfaceSubtle, colors.surfacePressed),
                border: colors.borderStrong,
                content: colors.text,
            };
        case "ghost":
            return {
                background: pick("transparent", colors.surfaceHover, colors.surfacePressed),
                border: "transparent",
                content: colors.text,
            };
    }
};
