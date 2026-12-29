"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Check from "lucide-react-native/icons/check";
import Copy from "lucide-react-native/icons/copy";
import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useAsyncAction } from "../hooks/useAsyncAction.js";
import { useClipboard } from "../platform/clipboard.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { Field } from "./Field.js";
import { IconButton } from "./IconButton.js";
import { Text } from "./Text.js";
/** Read-only value box with one-click copy and optional masking. */
export const CopyField = ({ value, monospace = false, masked, revealable, defaultRevealed = false, onCopy, copyLabel = "Copy", copiedLabel = "Copied", copiedDurationMs = 2000, label, helperText, error, required, "aria-label": ariaLabel, testID, styles: slotStyles, style, }) => {
    const { spacing } = useTheme();
    const styles = useStyles();
    const slot = useSlots("CopyField", slotStyles);
    const isMasked = masked ?? revealable === true;
    const canReveal = isMasked && (revealable ?? true);
    const [revealed, setRevealed] = useState(defaultRevealed);
    const [state, setState] = useState("idle");
    const copying = useAsyncAction();
    const clipboard = useClipboard();
    const canCopy = clipboard.canCopy || onCopy !== undefined;
    const hidden = isMasked && !revealed;
    const id = (part) => testID ? `${testID}-${part}` : `copy-field-${part}`;
    useEffect(() => {
        if (state !== "copied")
            return;
        const timer = setTimeout(() => setState("idle"), copiedDurationMs);
        return () => clearTimeout(timer);
    }, [state, copiedDurationMs]);
    const handleCopy = async () => {
        const result = await copying.run(async () => {
            const copied = await clipboard.copyText(value);
            if (!onCopy)
                return copied;
            const answer = await onCopy(value, { copied });
            return copied || answer !== false;
        }, "");
        setState(result.ok && result.value ? "copied" : "failed");
    };
    return (_jsx(Field, { label: label, helperText: helperText, error: error, required: required, slots: {
            root: slot("root", undefined, style),
            label: slot("label"),
            message: slot("message"),
        }, children: _jsxs(View, { style: styles.stack, testID: testID, children: [_jsxs(View, { style: slot("control", styles.control), children: [_jsx(Text, { variant: monospace ? "mono" : "control", selectable: !hidden, "aria-label": ariaLabel ?? (hidden ? `${label ?? "Value"}, hidden` : value), style: slot("value", styles.value), testID: id("value"), children: hidden ? "••••••••••••" : value }), (canReveal || canCopy) && (_jsxs(View, { style: slot("actions", styles.actions), children: [canReveal && (_jsx(IconButton, { icon: revealed ? EyeOff : Eye, size: "sm", variant: "ghost", "aria-label": revealed ? "Hide value" : "Reveal value", pressed: revealed, onPress: () => setRevealed((r) => !r), testID: id("reveal") })), canCopy && (_jsx(Button, { size: "sm", variant: "outline", leftIcon: state === "copied" ? Check : Copy, onPress: () => void handleCopy(), style: slot("copyButton"), testID: id("copy"), children: state === "copied" ? copiedLabel : copyLabel }))] }))] }), _jsx(Collapsible, { open: state === "failed", gap: spacing.xs, unmountOnCollapse: true, children: state === "failed" && (_jsx(Text, { variant: "caption", tone: "muted", role: "status", children: "Copying does not work here. Select the value and copy it yourself." })) })] }) }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
    stack: { gap: spacing.xs },
    control: {
        alignItems: "center",
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexDirection: "row",
        gap: spacing.sm,
        paddingLeft: spacing.md,
        paddingRight: spacing.sm,
        paddingVertical: spacing.xs,
    },
    value: { flex: 1, minWidth: 0 },
    actions: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
}));
