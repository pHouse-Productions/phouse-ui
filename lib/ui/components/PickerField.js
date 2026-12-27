"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import X from "lucide-react-native/icons/x";
import { useId, useRef } from "react";
import { Pressable, View, } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { webProps } from "../platform/web.js";
import { splitIconStyle } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getControlHeight } from "../tokens/scales.js";
import { BottomSheet } from "./BottomSheet.js";
import { Chevron } from "./Chevron.js";
import { Field } from "./Field.js";
import { IconButton } from "./IconButton.js";
import { PopoverPanel } from "./PopoverPanel.js";
import { SlotIcon } from "./SlotIcon.js";
import { Text } from "./Text.js";
/**
 * The frame of a field that opens a picker: a popover on wide screens, a bottom
 * sheet on phones. The clear button sits beside the pressable value, because a
 * button cannot hold another one.
 */
export const PickerField = ({ field: { label, helperText, error, required, "aria-label": ariaLabel, placeholder = "Select", disabled = false, invalid = false, size = "md", testID, }, icon, text, spokenText = text ?? "none selected", chips, isOpen, onClose, triggerProps, onClear, previous, next, slot, style, panelSize, measureKey, scrollable = true, footer, children, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const { isWide, touch } = useResponsive();
    const messageId = useId();
    const anchor = useRef(null);
    const triggerRef = useRef(null);
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const hasError = Boolean(error) || invalid;
    const name = ariaLabel ?? label ?? placeholder;
    const height = getControlHeight(size, touch, density);
    const stepButton = (step, direction) => (_jsx(IconButton, { icon: direction, variant: "outline", size: size, "aria-label": step.label, disabled: disabled || step.disabled, onPress: step.onPress }));
    const valueStyle = slot(["value", text === null && "placeholder", disabled && "valueDisabled"], [styles.value, touch && styles.valueTouch]);
    return (_jsxs(Field, { label: label, helperText: helperText, error: error, required: required, messageId: messageId, slots: {
            root: slot("root", undefined, style),
            label: slot("label"),
            message: slot("message"),
        }, children: [_jsxs(View, { style: styles.row, children: [previous && stepButton(previous, ChevronLeft), _jsxs(View, { ref: anchor, style: slot([
                            "trigger",
                            isOpen && "triggerOpen",
                            hasError && "triggerInvalid",
                            disabled && "triggerDisabled",
                        ], [
                            styles.frame,
                            { minHeight: height },
                            hovered && !disabled && styles.frameHovered,
                            isOpen && styles.frameOpen,
                            hasError && styles.frameInvalid,
                            disabled && styles.frameDisabled,
                            focusRing,
                        ]), children: [chips, _jsxs(Pressable, { ...interactionProps, ...triggerProps, ...webProps({
                                    "aria-activedescendant": undefined, // Focus moves into the panel.
                                    "aria-invalid": hasError || undefined,
                                    "aria-describedby": error || helperText ? messageId : undefined,
                                }), ref: triggerRef, role: "button", "aria-label": `${name}: ${spokenText}`, disabled: disabled, testID: testID, style: [styles.trigger, { minHeight: height - 4 }], children: [icon && (_jsx(SlotIcon, { icon: icon, size: 16, color: colors.textSubtle, style: slot("icon") })), _jsx(Text, { variant: "control", tabular: true, numberOfLines: 1, tone: text === null || disabled ? "subtle" : "default", style: valueStyle, children: text ?? placeholder }), !onClear && (_jsx(Chevron, { open: isOpen, size: 16, color: colors.textSubtle, style: slot("chevron") }))] }), onClear && !disabled && (_jsx(ClearButton, { label: `Clear ${name.toLowerCase()}`, width: touch ? 44 : 28, slot: slot, onPress: () => {
                                    onClear();
                                    // This button goes away, so keep the keyboard's place.
                                    triggerRef.current?.focus();
                                } }))] }), next && stepButton(next, ChevronRight)] }), isWide ? (_jsx(PopoverPanel, { visible: isOpen, onClose: onClose, name: name, anchor: anchor, size: panelSize, measureKey: measureKey, slot: (base) => slot("popover", base), testID: "picker-popover", children: children })) : (_jsx(BottomSheet, { visible: isOpen, onClose: onClose, title: label ?? name, scrollable: scrollable, footer: footer, children: children }))] }));
};
const ClearButton = ({ label, width, slot, onPress, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const { frame, color } = splitIconStyle(slot("clearButton", [styles.clear, { width }, focusRing]), hovered ? colors.text : colors.textSubtle);
    return (_jsx(Pressable, { ...interactionProps, role: "button", "aria-label": label, onPress: onPress, style: frame, children: _jsx(X, { size: 16, color: color, strokeWidth: 2 }) }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => ({
    row: { alignItems: "flex-start", flexDirection: "row", gap: spacing.xs },
    frame: {
        alignItems: "center",
        backgroundColor: colors.surface,
        borderColor: colors.borderStrong,
        borderRadius: radii.md,
        borderWidth: borders.width,
        columnGap: spacing.xs,
        flex: 1,
        flexDirection: "row",
        flexWrap: "wrap",
        minWidth: 0,
        paddingHorizontal: getDensityScale(density).space(spacing.md),
    },
    frameHovered: { borderColor: colors.controlBorder },
    frameOpen: { borderColor: colors.focusRing },
    frameInvalid: { borderColor: colors.danger },
    frameDisabled: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
    },
    trigger: {
        alignItems: "center",
        flex: 1,
        flexDirection: "row",
        gap: spacing.sm,
        minWidth: 80,
        outlineWidth: 0,
    },
    value: { flex: 1 },
    valueTouch: { fontSize: Math.max(16, typography.control.fontSize) },
    clear: {
        alignItems: "center",
        alignSelf: "stretch",
        borderRadius: radii.sm,
        justifyContent: "center",
        marginRight: -spacing.sm,
    },
}));
