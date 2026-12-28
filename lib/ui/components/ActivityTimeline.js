"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronUp from "lucide-react-native/icons/chevron-up";
import { useId, useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { textSize } from "../tokens/scales.js";
import { getToneColors } from "../tokens/theme.js";
import { Badge } from "./Badge.js";
import { Button } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { getLinkProps } from "./linkProps.js";
import { LoadMore } from "./LoadMore.js";
import { Heading, Text } from "./Text.js";
const groupByDay = (items) => {
    const groups = [];
    for (const item of items) {
        const last = groups.at(-1);
        if (last && last.day === item.dateGroup)
            last.items.push(item);
        else {
            // Counts repeats, so a group keeps its key when events join either end.
            const repeats = groups.filter(({ day }) => day === item.dateGroup).length;
            groups.push({
                key: `${item.dateGroup ?? ""}-${repeats}`,
                day: item.dateGroup,
                items: [item],
            });
        }
    }
    return groups;
};
/** What happened to a record, newest first. */
export const ActivityTimeline = ({ items, "aria-label": ariaLabel = "Activity", hasMore = false, onLoadMore, loadingMore = false, loadMoreError, totalCount, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("ActivityTimeline", slotStyles);
    const draw = (events) => events.map((item, index) => (_jsx(Event, { item: item, isLast: index === events.length - 1, slot: slot }, item.id)));
    const hasDays = items.some(({ dateGroup }) => dateGroup !== undefined);
    // Not `hasMore`, so the last page does not build the list again and close details.
    if (!hasDays && onLoadMore === undefined)
        return (_jsx(View, { role: "list", "aria-label": ariaLabel, style: slot("root", styles.list, style), children: draw(items) }));
    return (_jsxs(View, { role: "group", "aria-label": ariaLabel, style: slot("root", styles.list, style), children: [groupByDay(items).map(({ key, day, items: events }) => (_jsxs(View, { style: slot("group", styles.list), children: [day !== undefined && (_jsx(Heading, { level: 3, variant: "label", tone: "muted", style: slot("groupTitle", styles.groupTitle), children: day })), _jsx(View, { role: "list", "aria-label": day ?? ariaLabel, style: styles.list, children: draw(events) })] }, key))), onLoadMore && hasMore && (_jsx(LoadMore, { loadedCount: items.length, totalCount: totalCount, hasMore: true, onLoadMore: onLoadMore, loading: loadingMore, error: loadMoreError }))] }));
};
const Event = ({ item, isLast, slot, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, 0);
    const [isOpen, setOpen] = useState(false);
    const detailId = useId();
    const { title, description, time, tone = "neutral", detail } = item;
    const badge = typeof item.badge === "string" ? { label: item.badge } : item.badge;
    const link = getLinkProps(item);
    const heading = _jsx(Text, { style: slot("title", styles.title), children: title });
    const words = (_jsxs(_Fragment, { children: [badge ? (_jsxs(View, { style: styles.titleRow, children: [heading, _jsx(Badge, { size: "sm", tone: badge.tone, children: badge.label })] })) : (heading), description && (_jsx(Text, { variant: "label", tone: "muted", style: slot("description", styles.description), children: description })), _jsx(Text, { variant: "caption", tone: "subtle", tabular: true, style: slot("time"), children: time })] }));
    return (_jsxs(View, { role: "listitem", style: slot("item", styles.item), children: [_jsxs(View, { style: styles.rail, children: [_jsx(View, { style: slot("marker", [
                            styles.marker,
                            { backgroundColor: getToneColors(colors, tone).solid },
                        ]) }), !isLast && _jsx(View, { style: slot("line", styles.line) })] }), _jsxs(View, { style: styles.text, children: [link ? (_jsx(Pressable, { ...interactionProps, ...link, "aria-label": [title, badge?.label, description, time]
                            .filter(Boolean)
                            .join(", "), style: slot(["link", hovered && "linkHovered", pressed && "linkPressed"], [styles.link, (hovered || pressed) && styles.linkOn, focusRing]), testID: `activity-${item.id}`, children: words })) : (words), detail != null && detail !== false && (_jsxs(_Fragment, { children: [_jsx(Button, { size: "sm", variant: "ghost", rightIcon: isOpen ? ChevronUp : ChevronDown, "aria-label": `${isOpen ? "Hide" : "Show"} details: ${title}`, "aria-expanded": isOpen, "aria-controls": detailId, onPress: () => setOpen((open) => !open), style: styles.toggle, testID: `activity-${item.id}-toggle`, children: isOpen ? "Hide details" : "Show details" }), _jsx(Collapsible, { open: isOpen, id: detailId, children: _jsx(View, { style: slot("detail", styles.detail), children: detail }) })] }))] })] }));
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
    titleRow: {
        alignItems: "center",
        columnGap: spacing.sm,
        flexDirection: "row",
        flexWrap: "wrap",
        rowGap: spacing.xxs,
    },
    // Its color reaches past the words, which stay in line with the others.
    link: {
        borderRadius: radii.sm,
        gap: spacing.xxs,
        marginHorizontal: -spacing.sm,
        marginVertical: -spacing.xs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
    },
    linkOn: { backgroundColor: colors.surfaceHover },
    toggle: { alignSelf: "flex-start", marginLeft: -spacing.md },
    detail: { paddingTop: spacing.xs },
    groupTitle: { paddingBottom: spacing.sm },
}));
