"use client";
export const getButtonColors = (colors, look, { hovered, pressed, disabled }, tone = "default") => {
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
                content: isDanger ? colors.dangerText : colors.text,
            };
        case "outline":
            if (isDanger)
                return {
                    background: pick(colors.surface, colors.dangerSoft, colors.dangerSoft),
                    border: colors.danger,
                    content: colors.dangerText,
                };
            return {
                background: pick(colors.surface, colors.surfaceSubtle, colors.surfacePressed),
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
                background: pick("transparent", colors.surfaceHover, colors.surfacePressed),
                border: "transparent",
                content: colors.text,
            };
    }
};
