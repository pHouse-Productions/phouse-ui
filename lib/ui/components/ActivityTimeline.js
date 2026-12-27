"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { View } from "react-native";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { textSize } from "../tokens/scales.js";
import { getToneColors } from "../tokens/theme.js";
import { Text } from "./Text.js";
/** What happened to a record, newest first. */
export const ActivityTimeline = ({ items, "aria-label": ariaLabel = "Activity", styles: slotStyles, style, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const slot = useSlots("ActivityTimeline", slotStyles);
    return (_jsx(View, { role: "list", "aria-label": ariaLabel, style: slot("root", styles.list, style), children: items.map(({ id, title, description, time, tone = "neutral" }, index) => (_jsxs(View, { role: "listitem", style: slot("item", styles.item), children: [_jsxs(View, { style: styles.rail, children: [_jsx(View, { style: slot("marker", [
                                styles.marker,
                                { backgroundColor: getToneColors(colors, tone).solid },
                            ]) }), index < items.length - 1 && (_jsx(View, { style: slot("line", styles.line) }))] }), _jsxs(View, { style: styles.text, children: [_jsx(Text, { style: slot("title", styles.title), children: title }), description && (_jsx(Text, { variant: "label", tone: "muted", style: slot("description", styles.description), children: description })), _jsx(Text, { variant: "caption", tone: "subtle", tabular: true, style: slot("time"), children: time })] })] }, id))) }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing, typography }) => ({
    list: { alignSelf: "stretch" },
    item: { flexDirection: "row", gap: spacing.md },
    rail: { alignItems: "center", width: 10 },
    marker: { borderRadius: radii.full, height: 10, marginTop: 5, width: 10 },
    line: {
        backgroundColor: colors.border,
        flex: 1,
        marginTop: spacing.xs,
        width: borders.width,
    },
    text: { flex: 1, gap: spacing.xxs, paddingBottom: spacing.lg },
    title: { fontWeight: "500", ...textSize(typography.control) },
    description: { fontWeight: "400" },
}));
