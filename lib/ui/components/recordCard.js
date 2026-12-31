"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Children, Fragment } from "react";
import { Pressable, View } from "react-native";
import { InsidePressableContext } from "../platform/InsidePressable.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { noOutline } from "../platform/web.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { textSize } from "../tokens/scales.js";
import { cellText, emptyCell, getTitleColumn, isTabular, } from "./recordColumn.js";
import { currentRow, getRowFocus, getOpener, isWords, TotalText, } from "./recordRow.js";
import { SelectBox } from "./recordTableParts.js";
import { Text } from "./Text.js";
import { rowFocusMark } from "./useRowNavigation.js";
/** Custom content of a card, or undefined to show the plain value. */
const drawCustom = (column, row) => (column.renderMobile ?? column.render)?.(row);
/** True when there is nothing to see, so no label or dot is left on its own. */
const isBlank = (node) => node === "" || Children.toArray(node).length === 0;
const cardIndentStep = 16;
/** Deeper cards stop here, so a phone keeps room for their words. */
const maxCardDepth = 4;
const getFacts = (columns, row, labelOf) => columns.flatMap((column) => {
    const custom = drawCustom(column, row);
    const text = cellText(column, row);
    const node = custom === undefined ? (text === emptyCell ? "" : text) : custom;
    return isBlank(node)
        ? []
        : [
            {
                key: column.key,
                label: labelOf(column),
                node,
                tabular: isTabular(column),
            },
        ];
});
/** Short values in one line, with a dot between them. */
const Facts = ({ facts, slot }) => {
    const styles = useStyles();
    return (_jsx(View, { style: styles.facts, children: facts.map(({ key, label, node, tabular }, index) => (_jsxs(Fragment, { children: [index > 0 && (_jsx(Text, { variant: "label", tone: "subtle", "aria-hidden": true, style: styles.dot, children: "\u00B7" })), isWords(node) ? (_jsx(Text, { variant: "label", tone: "muted", tabular: tabular, numberOfLines: 1, style: slot("cardText", styles.fact), children: `${label} ${node}`.trim() })) : (_jsxs(View, { style: styles.customFact, children: [label !== "" && (_jsx(Text, { variant: "label", tone: "muted", style: slot("cardText", styles.fact), children: label })), node] }))] }, key))) }));
};
/**
 * One record on a card: its title and status, then what it is about, then its
 * number, date and amount.
 */
export const RecordCard = ({ row, columns, index, label, active, selected, slot, onPress, href, depth, onToggle, rowActions, rowActionsPlacement, navigation, }) => {
    const styles = useStyles();
    const { pressed, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    const isSplit = onToggle !== undefined || rowActions !== undefined;
    const title = getTitleColumn(columns);
    const columnsAt = (name) => columns.filter((column) => column !== title && (column.mobile ?? "meta") === name);
    const [status] = columnsAt("status");
    const statusText = status ? cellText(status, row).toLowerCase() : null;
    const customStatus = status && drawCustom(status, row);
    const customTitle = title && drawCustom(title, row);
    const subtitles = getFacts(columnsAt("subtitle"), row, ({ mobileLabel = "" }) => mobileLabel);
    const metas = getFacts(columnsAt("meta"), row, 
    // A "Scheduled" badge already says what "Scheduled Mar 18" would repeat.
    ({ mobileLabel, header }) => {
        const words = mobileLabel ?? header;
        return words.toLowerCase() === statusText ? "" : words;
    });
    const values = getFacts(columnsAt("value"), row, ({ mobileLabel = "" }) => mobileLabel);
    const open = getOpener({ row, href, onPress });
    const content = (_jsxs(InsidePressableContext.Provider, { value: open !== undefined, children: [_jsxs(View, { style: styles.top, children: [_jsx(View, { style: styles.title, children: title &&
                            (customTitle === undefined || isWords(customTitle) ? (_jsx(Text, { numberOfLines: 1, style: slot("cardTitle", styles.titleText), children: customTitle ?? cellText(title, row) })) : (customTitle)) }), status && (_jsx(View, { style: styles.status, children: customStatus === undefined || isWords(customStatus) ? (_jsx(Text, { variant: "label", tone: "muted", children: customStatus ?? cellText(status, row) })) : (customStatus) }))] }), subtitles.length > 0 && _jsx(Facts, { facts: subtitles, slot: slot }), (metas.length > 0 || values.length > 0) && (_jsxs(View, { style: styles.bottom, children: [_jsx(Facts, { facts: metas, slot: slot }), values.map(({ key, label: words, node }) => isWords(node) ? (_jsx(Text, { variant: "label", tabular: true, style: slot("cardValue", styles.value), children: `${words} ${node}`.trim() }, key)) : (_jsx(View, { style: styles.status, children: node }, key)))] }))] }));
    const cardFocus = !open && getRowFocus(navigation, interactionProps);
    const cardStyle = slot([
        "card",
        index % 2 === 1 && !active && !selected && "cardAlternate",
        pressed && "cardPressed",
        selected && "cardSelected",
        active && "cardActive",
    ], [
        styles.card,
        isSplit && styles.cardSplit,
        pressed && styles.pressed,
        selected && styles.selected,
        active && styles.active,
        (!isSplit || cardFocus) && focusRing,
    ]);
    const opener = open && {
        ...interactionProps,
        ...(navigation.hasKeys && rowFocusMark),
        role: "button",
        "aria-label": label,
        ...open,
    };
    return (_jsx(View, { ...currentRow(active), ...cardFocus, ref: navigation.frameRef, role: "listitem", style: [
            depth > 0 && {
                marginLeft: Math.min(depth, maxCardDepth) * cardIndentStep,
            },
            // The card inside draws the ring.
            cardFocus && noOutline,
        ], testID: "record-card", children: !isSplit ? (opener ? (_jsx(Pressable, { ...opener, style: cardStyle, children: content })) : (_jsx(View, { style: cardStyle, children: content }))) : (_jsxs(View, { style: cardStyle, children: [onToggle && (_jsx(View, { style: styles.select, children: _jsx(SelectBox, { checked: selected, label: `Select ${label ?? `record ${index + 1}`}`, slot: slot, inCard: true, onToggle: onToggle, testID: "select-row" }) })), opener ? (_jsx(Pressable, { ...opener, style: [styles.press, focusRing], testID: "record-open", children: content })) : (_jsx(View, { style: styles.press, children: content })), rowActions && (_jsx(View, { style: slot("rowActions", rowActionsPlacement === "inline"
                        ? styles.actionsInline
                        : styles.actions), children: rowActions(row) }))] })) }));
};
/** The totals on a card of their own, each with its column's name. */
export const SummaryCard = ({ columns, values, slot, }) => {
    const styles = useStyles();
    const title = getTitleColumn(columns);
    const heading = title && values[title.key];
    const lines = columns.filter((column) => column !== title && !isBlank(values[column.key]));
    return (_jsxs(View, { role: "group", "aria-label": isWords(heading) ? String(heading) : "Totals", style: slot(["card", "summaryRow"], [styles.card, styles.summary]), testID: "record-totals", children: [!isBlank(heading) && _jsx(TotalText, { slot: slot, children: heading }), lines.map((column) => (_jsxs(View, { style: styles.bottom, children: [_jsx(Text, { variant: "label", tone: "muted", style: slot("cardText", styles.fact), children: column.mobileLabel || column.header }), _jsx(TotalText, { slot: slot, children: values[column.key] })] }, column.key)))] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
    const { space } = getDensityScale(density);
    const padding = space(spacing.md);
    return {
        card: {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radii.lg,
            borderWidth: borders.width,
            flexGrow: 1,
            gap: spacing.xs,
            padding,
        },
        summary: {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.borderStrong,
            flexGrow: 0,
        },
        cardSplit: { flexDirection: "row", gap: 0 },
        pressed: { backgroundColor: colors.surfaceSubtle },
        selected: {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.accent,
        },
        active: {
            backgroundColor: colors.accentSoft,
            borderColor: colors.accent,
            boxShadow: `inset 3px 0px 0px ${colors.accent}`,
        },
        // The box sits on the title's line, and its press area fills the corner.
        select: {
            justifyContent: "center",
            height: padding * 2 + 24,
            marginBottom: -padding,
            marginTop: -padding,
        },
        press: { flex: 1, gap: spacing.xs, minWidth: 0 },
        actions: { marginRight: -spacing.sm, marginTop: -spacing.sm },
        actionsInline: {
            alignSelf: "center",
            flexShrink: 0,
            marginLeft: spacing.sm,
        },
        top: {
            alignItems: "center",
            flexDirection: "row",
            gap: spacing.sm,
            minHeight: 24,
        },
        title: { flex: 1, minWidth: 0 },
        titleText: { ...textSize(typography.body), fontWeight: "600" },
        status: { flexShrink: 0, maxWidth: "50%" },
        facts: {
            alignItems: "center",
            flexDirection: "row",
            flexShrink: 1,
            gap: 6,
            minHeight: 18,
            minWidth: 0,
        },
        fact: { flexShrink: 1, fontWeight: "400" },
        customFact: {
            alignItems: "center",
            flexDirection: "row",
            flexShrink: 1,
            gap: spacing.xs,
            minWidth: 0,
        },
        dot: { flexShrink: 0 },
        bottom: {
            alignItems: "center",
            flexDirection: "row",
            gap: spacing.md,
            justifyContent: "space-between",
        },
        value: { flexShrink: 0, fontWeight: "600" },
    };
});
