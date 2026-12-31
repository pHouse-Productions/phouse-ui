"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId } from "react";
import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useCssTransition } from "../platform/useMotion.js";
import { useResponsive } from "../platform/useResponsive.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getControlHeight } from "../tokens/scales.js";
import { CheckMark } from "./CheckMark.js";
import { Text } from "./Text.js";
export const Checkbox = ({ label, description, hideLabel = false, hint, checked, indeterminate = false, onCheckedChange, disabled = false, tone = "default", testID, styles: slotStyles, style, }) => {
    const { colors, density, typeScale } = useTheme();
    const styles = useStyles();
    const slot = useSlots("Checkbox", slotStyles);
    const { touch } = useResponsive();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const hintId = useId();
    const height = getControlHeight("sm", touch, density);
    const hasText = !hideLabel || Boolean(description) || Boolean(hint);
    const toggle = () => onCheckedChange(!checked);
    const danger = tone === "danger";
    const fill = danger ? colors.danger : colors.accent;
    const ink = danger ? colors.onDanger : colors.onAccent;
    const mark = indeterminate ? "mixed" : checked;
    const filled = mark !== false;
    const transition = useCssTransition("background-color, border-color");
    const boxStyle = slot(["box", filled && "boxChecked"], [
        styles.box,
        transition,
        hovered && { borderColor: fill },
        filled && { backgroundColor: fill, borderColor: fill },
        disabled && styles.boxDisabled,
    ]);
    return (_jsxs(Pressable, { ...interactionProps, ...webProps({
            "aria-describedby": hint ? hintId : undefined,
            onKeyDown: (event) => {
                if (event.key !== " " || disabled)
                    return;
                event.preventDefault();
                toggle();
            },
        }), role: "checkbox", "aria-label": label, "aria-checked": mark, accessibilityHint: hint ? [description, hint].filter(Boolean).join(" ") : description, disabled: disabled, onPress: toggle, testID: testID, style: slot("root", [
            styles.row,
            {
                paddingVertical: Math.max(0, (height - typeScale.body.lineHeight) / 2),
            },
            danger && styles.danger,
            !hasText && [styles.bare, { minWidth: height }],
            focusRing,
        ], style), children: [_jsx(View, { style: boxStyle, children: _jsx(CheckMark, { checked: mark, color: disabled ? colors.textSubtle : ink, style: slot("icon") }) }), hasText && (_jsxs(View, { style: styles.text, children: [!hideLabel && (_jsx(Text, { tone: disabled ? "subtle" : "default", style: slot("label", styles.label), children: label })), Boolean(description) && (_jsx(Text, { variant: "label", tone: "subtle", style: slot("description", styles.description), children: description })), Boolean(hint) && (_jsx(Text, { id: hintId, variant: "caption", tone: disabled ? "subtle" : "muted", style: slot("hint"), children: hint }))] }))] }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing, typography }) => ({
    row: {
        alignItems: "flex-start",
        alignSelf: "stretch",
        borderRadius: radii.md,
        flexDirection: "row",
        gap: spacing.md,
    },
    // Only the box is left, so the row hugs it, with room to hit it.
    bare: { alignSelf: "flex-start" },
    danger: {
        backgroundColor: colors.dangerSoft,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
    },
    box: {
        alignItems: "center",
        backgroundColor: colors.surface,
        borderColor: colors.controlBorder,
        borderRadius: radii.sm,
        // A little heavier than a frame, because the box is small.
        borderWidth: Math.max(1.5, borders.width),
        height: 20,
        justifyContent: "center",
        // Centers the box on the first line of the label.
        marginTop: (typography.body.lineHeight - 20) / 2,
        width: 20,
    },
    boxDisabled: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.borderStrong,
    },
    text: { flex: 1, gap: spacing.xxs },
    label: { fontSize: typography.control.fontSize },
    description: { fontWeight: "400" },
}));
