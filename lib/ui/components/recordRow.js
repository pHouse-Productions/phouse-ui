"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import ChevronsUpDown from "lucide-react-native/icons/chevrons-up-down";
import { Pressable, StyleSheet, View, } from "react-native";
import { InsidePressableContext } from "../platform/InsidePressable.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { webProps, webStyle } from "../platform/web.js";
import { splitIconStyle } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { textSize } from "../tokens/scales.js";
import { alignmentOf, cellText, getTitleColumn, isTabular, } from "./recordColumn.js";
import { SelectBox } from "./recordTableParts.js";
import { rowFocusMark } from "./useRowNavigation.js";
import { opensElsewhere } from "./sideMenuModel.js";
import { Text } from "./Text.js";
/** How far each level of `getRowDepth` moves the first cell to the right. */
export const indentStep = 20;
/** The room a row's box takes. Its press area reaches further on phones. */
export const getSelectWidth = (touch) => (touch ? 32 : 28);
/** Bare words crash outside a `Text` on phones, so they get one. */
export const isWords = (node) => typeof node === "string" || typeof node === "number";
export const HeaderCell = ({ column, cell, sort, slot, onSort, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, 0);
    const direction = sort?.key === column.key ? sort.direction : null;
    const right = alignmentOf(column) === "right";
    const label = (_jsx(Text, { variant: "caption", numberOfLines: 1, style: slot("headerText", [
            styles.headerText,
            { color: direction || hovered ? colors.text : colors.textMuted },
        ]), children: column.header }));
    // The arrow follows a custom header text color.
    const inkFallback = direction ? colors.text : colors.textSubtle;
    const { color: ink } = splitIconStyle(slot("headerText", { color: inkFallback }), inkFallback);
    const Icon = direction
        ? direction === "asc"
            ? ArrowUp
            : ArrowDown
        : ChevronsUpDown;
    return (_jsx(View, { ...webProps({
            "aria-sort": direction
                ? direction === "asc"
                    ? "ascending"
                    : "descending"
                : undefined,
        }), role: "columnheader", style: slot("headerCell", [styles.headerCell, cell]), children: column.sortable === false ? (label) : (_jsxs(Pressable, { ...interactionProps, role: "button", "aria-label": `Sort by ${column.header}`, onPress: onSort, style: [
                styles.headerButton,
                right && styles.headerButtonRight,
                focusRing,
            ], children: [label, _jsx(Icon, { size: 12, color: ink, strokeWidth: 2.25 })] })) }));
};
/** Lets a row that nothing opens take the focus, so the arrow keys work there too. */
export const getRowFocus = ({ hasKeys, isTabStop }, { onFocus, onBlur }) => hasKeys && {
    ...rowFocusMark,
    tabIndex: isTabStop ? 0 : -1,
    onFocus: (event) => {
        // A button in the row draws its own ring.
        if (event.target === event.currentTarget)
            onFocus(event);
    },
    onBlur,
};
/**
 * What a press on a row does, or undefined when nothing opens it. A link leaves
 * modified clicks to the browser, and every click when there is no `onPress`.
 */
export const getOpener = ({ row, href, onPress, }) => {
    if (href === undefined)
        return onPress && { onPress: () => onPress(row) };
    return {
        href,
        role: "link",
        onPress: (event) => {
            if (!onPress || opensElsewhere(event))
                return;
            event.preventDefault();
            onPress(row);
        },
    };
};
/** Marks the open row for screen readers. */
export const currentRow = (active) => webProps({ "aria-current": active ? "true" : undefined });
/** Custom content, or the value as text. Bare words from `render` are text too. */
const Cell = ({ column, columns, row, slot, }) => {
    const styles = useStyles();
    const custom = column.render?.(row);
    if (custom !== undefined && !isWords(custom))
        return custom;
    const leads = column === columns[0] || column === getTitleColumn(columns);
    const { emphasis = leads ? "strong" : "muted" } = column;
    return (_jsx(Text, { numberOfLines: 1, tone: emphasis === "muted" ? "muted" : "default", tabular: isTabular(column), style: slot("cellText", [
            styles.cellText,
            emphasis === "strong" && styles.cellStrong,
        ]), children: custom ?? cellText(column, row) }));
};
export const TableRow = ({ row, columns, index, label, active, selected, slot, onPress, href, depth, onToggle, rowActions, rowActionsWidth, layoutOf, endsFrame = false, navigation, }) => {
    const styles = useStyles();
    const { touch } = useResponsive();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible, -2);
    // The box and the actions need a place beside the part that opens the row.
    const isSplit = onToggle !== undefined || rowActions !== undefined;
    const opener = getOpener({ row, href, onPress });
    const { frameRef } = navigation;
    const openerMark = navigation.hasKeys && rowFocusMark;
    const rowFocus = !opener && getRowFocus(navigation, interactionProps);
    const isHovered = hovered && opener !== undefined;
    const rowStyle = slot([
        "row",
        index % 2 === 1 && !active && !selected && "rowAlternate",
        isHovered && "rowHovered",
        selected && "rowSelected",
        active && "rowActive",
    ], [
        styles.row,
        touch && opener !== undefined && styles.rowTouch,
        index === 0 && styles.rowFirst,
        endsFrame && styles.rowLast,
        isHovered && styles.rowHovered,
        selected && styles.rowSelected,
        active && styles.rowActive,
        frameRef && styles.rowReveal,
        (!isSplit || rowFocus) && focusRing,
    ]);
    const title = getTitleColumn(columns);
    const cells = columns.map((column) => {
        const content = (_jsx(Cell, { column: column, columns: columns, row: row, slot: slot }));
        return (_jsx(View, { role: "cell", style: slot("cell", [styles.cell, layoutOf(column)]), children: depth > 0 && column === title ? (_jsx(View, { style: [styles.indent, { paddingLeft: depth * indentStep }], testID: "record-indent", children: content })) : (content) }, column.key));
    });
    const pressableCells = (_jsx(InsidePressableContext.Provider, { value: true, children: cells }));
    if (!isSplit) {
        // The link fills the row, which stays a row for screen readers.
        if (opener && "href" in opener)
            return (_jsx(View, { ...currentRow(active), ref: frameRef, role: "row", style: frameRef && styles.rowReveal, children: _jsx(Pressable, { ...interactionProps, ...openerMark, ...opener, "aria-label": label, style: rowStyle, testID: "record-open", children: pressableCells }) }));
        return opener ? (_jsx(Pressable, { ...interactionProps, ...currentRow(active), ...openerMark, ...opener, ref: frameRef, role: "row", "aria-label": label, style: rowStyle, children: pressableCells })) : (_jsx(View, { ...currentRow(active), ...rowFocus, ref: frameRef, role: "row", "aria-label": label, style: rowStyle, children: cells }));
    }
    // Keeps the columns under their headers in a theme with its own gap.
    const { gap } = StyleSheet.flatten(rowStyle) ?? {};
    return (_jsxs(View, { ...currentRow(active), ...rowFocus, ref: frameRef, role: "row", "aria-selected": onToggle ? selected : undefined, style: rowStyle, children: [onToggle && (_jsx(View, { role: "cell", style: styles.selectCell, children: _jsx(SelectBox, { checked: selected, label: `Select ${label ?? `row ${index + 1}`}`, slot: slot, onToggle: onToggle, testID: "select-row" }) })), opener ? (_jsx(Pressable, { ...interactionProps, ...openerMark, ...opener, "aria-label": label, style: [styles.rowPress, { gap }, focusRing], testID: "record-open", children: pressableCells })) : (cells), rowActions && (_jsx(View, { role: "cell", style: slot("rowActions", [
                    styles.rowActions,
                    { width: rowActionsWidth },
                ]), children: rowActions(row) }))] }));
};
/** One total. Bare words and numbers line up with the digits above them. */
export const TotalText = ({ children, slot, }) => {
    const styles = useStyles();
    return isWords(children) ? (_jsx(Text, { numberOfLines: 1, tabular: true, style: slot("summaryText", [styles.cellText, styles.summaryText]), children: children })) : (children);
};
/** The totals, under the columns they add up. */
export const SummaryRow = ({ columns, values, slot, hasSelect, rowActionsWidth, layoutOf, endsFrame = false, }) => {
    const styles = useStyles();
    const { touch } = useResponsive();
    const title = getTitleColumn(columns);
    return (_jsxs(View, { role: "row", style: slot(["row", "summaryRow"], [styles.row, styles.summaryRow, endsFrame && styles.rowLast]), testID: "record-totals", children: [hasSelect && (_jsx(View, { role: "cell", style: { width: getSelectWidth(touch) } })), columns.map((column) => (_jsx(View, { role: column === title ? "rowheader" : "cell", style: slot("cell", [styles.cell, layoutOf(column)]), children: _jsx(TotalText, { slot: slot, children: values[column.key] }) }, column.key))), rowActionsWidth !== null && (_jsx(View, { role: "cell", style: { width: rowActionsWidth } }))] }));
};
const sum = (...values) => values.reduce((total, value) => total + (typeof value === "number" ? value : 0), 0);
/** Room that a row and its cells take besides their content, in any theme. */
export const useRowMetrics = (slot) => {
    const styles = useStyles();
    const sides = (style) => {
        const across = style.paddingHorizontal ?? style.padding;
        const border = style.borderWidth;
        return sum(style.paddingLeft ?? across, style.paddingRight ?? across, style.borderLeftWidth ?? border, style.borderRightWidth ?? border);
    };
    const row = StyleSheet.flatten(slot("row", styles.row)) ?? {};
    const cell = StyleSheet.flatten(slot("cell", styles.cell)) ?? {};
    return { gap: sum(row.gap), padding: sides(row), cellPadding: sides(cell) };
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
    const { space, tableHeader, tableRow } = getDensityScale(density);
    const corner = Math.max(0, radii.lg - borders.width);
    return {
        headerCell: { justifyContent: "center" },
        headerText: { fontWeight: "500", letterSpacing: 0 },
        headerButton: {
            alignItems: "center",
            borderRadius: radii.sm,
            flexDirection: "row",
            gap: spacing.xs,
            height: 28,
            marginHorizontal: -spacing.xs,
            maxWidth: "100%",
            paddingHorizontal: spacing.xs,
        },
        headerButtonRight: { flexDirection: "row-reverse" },
        row: {
            alignItems: "center",
            borderTopColor: colors.border,
            borderTopWidth: borders.width,
            flexDirection: "row",
            gap: spacing.lg,
            minHeight: tableRow,
            paddingHorizontal: space(spacing.lg),
            paddingVertical: space(spacing.sm),
        },
        rowTouch: { minHeight: Math.max(44, tableRow) },
        rowFirst: { borderTopWidth: 0 },
        rowLast: {
            borderBottomLeftRadius: corner,
            borderBottomRightRadius: corner,
        },
        // The header sticks to the top and would cover a row that scrolls up to it.
        rowReveal: webStyle({ scrollMarginTop: tableHeader }),
        rowHovered: { backgroundColor: colors.surfaceSubtle },
        rowSelected: { backgroundColor: colors.surfaceSubtle },
        rowActive: {
            backgroundColor: colors.accentSoft,
            boxShadow: `inset 3px 0px 0px ${colors.accent}`,
        },
        rowPress: {
            alignItems: "center",
            alignSelf: "stretch",
            flex: 1,
            flexDirection: "row",
            minWidth: 0,
        },
        rowActions: { alignItems: "flex-end" },
        selectCell: { alignSelf: "stretch", justifyContent: "center" },
        cell: { justifyContent: "center" },
        indent: { maxWidth: "100%" },
        summaryRow: {
            backgroundColor: colors.surfaceSubtle,
            borderTopColor: colors.borderStrong,
        },
        summaryText: { fontWeight: "600" },
        cellText: textSize(typography.control),
        cellStrong: { fontWeight: "500" },
    };
});
