"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import CircleCheck from "lucide-react-native/icons/circle-check";
import Info from "lucide-react-native/icons/info";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import X from "lucide-react-native/icons/x";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { textSize } from "../tokens/scales.js";
import { getDensityScale } from "../tokens/density.js";
import { getToneColors } from "../tokens/theme.js";
import { IconButton } from "./IconButton.js";
import { SlotIcon } from "./SlotIcon.js";
import { Text } from "./Text.js";
export const feedbackTones = {
    info: { icon: Info, status: "accent" },
    success: { icon: CircleCheck, status: "success" },
    warning: { icon: TriangleAlert, status: "warning" },
    danger: { icon: CircleAlert, status: "danger" },
};
/** Inline callout that stays next to the content it explains. */
export const Banner = ({ title, children, tone = "info", action, onDismiss, styles: slotStyles, style, }) => {
    const { colors, spacing } = useTheme();
    const styles = useStyles();
    const slot = useSlots("Banner", slotStyles);
    const { touch } = useResponsive();
    const { icon, status } = feedbackTones[tone];
    const palette = getToneColors(colors, status);
    return (_jsxs(View, { role: tone === "danger" ? "alert" : "status", style: slot("root", [styles.banner, { backgroundColor: palette.soft }], style), children: [_jsx(SlotIcon, { icon: icon, size: 18, color: palette.text, style: slot("icon", styles.icon) }), _jsxs(View, { style: slot("content", styles.content), children: [_jsx(Text, { style: slot("title", styles.title), children: title }), children && (_jsx(Text, { tone: "muted", style: slot("body", styles.body), children: children })), action && _jsx(View, { style: slot("action", styles.action), children: action })] }), onDismiss && (_jsx(View, { style: { margin: touch ? -spacing.md : -6 }, children: _jsx(IconButton, { icon: X, size: "sm", "aria-label": `Dismiss ${title}`, onPress: () => onDismiss() }) }))] }));
};
const useStyles = createThemedStyles(({ density, radii, spacing, typography }) => ({
    banner: {
        alignSelf: "stretch",
        borderRadius: radii.md,
        flexDirection: "row",
        gap: spacing.md,
        padding: getDensityScale(density).space(spacing.md),
    },
    icon: { paddingTop: 1 },
    content: { flex: 1, gap: spacing.xxs },
    title: { fontWeight: "600", ...textSize(typography.control) },
    body: textSize(typography.control),
    action: { marginTop: spacing.sm },
}));
