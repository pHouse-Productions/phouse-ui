"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import Check from "lucide-react-native/icons/check";
import Copy from "lucide-react-native/icons/copy";
import { Fragment, useContext, useEffect, useMemo, useState, } from "react";
import { Linking, Platform, Text as NativeText, ScrollView, StyleSheet, View, } from "react-native";
import { useClipboard } from "../platform/clipboard.js";
import { getBrowserWindow, isWeb, webProps, webStyle } from "../platform/web.js";
import { applyFont, getFontStyle, pickFace } from "../theme/fonts.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { CheckMark } from "./CheckMark.js";
import { getLinkProps } from "./linkProps.js";
import { MarkdownConfigContext, } from "./markdownConfig.js";
import { isMailLink } from "./markdownLink.js";
import { MarkdownLinkDialog } from "./MarkdownLinkDialog.js";
import { getAppPath, parseMarkdown, toPlainText, } from "./markdownModel.js";
import { getMarkdownTableLayout, getNumericColumns, } from "./markdownTable.js";
import { useScrollFade } from "./ScrollRow.js";
import { Heading, Text } from "./Text.js";
/** Shows Markdown as text and views. It never runs or draws HTML. */
export const MarkdownView = ({ value, onLinkPress: ownLinkPress, links: ownLinks, prepare: ownPrepare, selectable = true, renderTableCell, testID, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("MarkdownView", slotStyles);
    const config = useContext(MarkdownConfigContext);
    const onLinkPress = ownLinkPress ?? config?.onLinkPress;
    const links = ownLinks ?? config?.links ?? "all";
    const prepare = ownPrepare ?? config?.prepare;
    /** Stays after closing, so the dialog keeps its words while it leaves. */
    const [asked, setAsked] = useState();
    const blocks = useMemo(() => parseMarkdown(value && prepare ? prepare(value) : (value ?? "")), [value, prepare]);
    if (blocks.length === 0)
        return null;
    return (_jsxs(_Fragment, { children: [_jsx(View, { testID: testID, style: slot("root", styles.blocks, style), children: _jsx(Blocks, { blocks: blocks, slot: slot, links: links, onLinkPress: onLinkPress, onAskLink: (href) => setAsked({ href, isOpen: true }), selectable: selectable, renderTableCell: renderTableCell }) }), asked && (_jsx(MarkdownLinkDialog, { href: asked.href, visible: asked.isOpen && links === "confirm", onClose: () => setAsked({ ...asked, isOpen: false }) }))] }));
};
const Blocks = ({ blocks, ...shared }) => blocks.map((block, index) => (_jsx(Block, { block: block, ...shared }, index)));
const Block = ({ block, ...shared }) => {
    const styles = useStyles();
    const { slot, selectable } = shared;
    switch (block.type) {
        case "heading":
            return (_jsx(Heading, { level: block.level, selectable: selectable, style: slot("heading", block.level === 4 && styles.smallHeading), children: _jsx(Inline, { nodes: block.children, isHeading: true, ...shared }) }));
        case "paragraph":
            return (_jsx(Text, { selectable: selectable, style: slot("text"), children: _jsx(Inline, { nodes: block.children, ...shared }) }));
        case "code":
            return _jsx(CodeBlock, { ...block, slot: slot });
        case "quote":
            return (_jsx(View, { style: slot("quote", [styles.blocks, styles.quote]), children: _jsx(Blocks, { blocks: block.blocks, ...shared }) }));
        case "list":
            return (_jsx(View, { role: "list", style: styles.list, children: block.items.map((item, index) => (_jsx(ListItem, { item: item, marker: block.start === null ? "•" : `${block.start + index}.`, ...shared }, index))) }));
        case "rule":
            return _jsx(View, { role: "separator", style: slot("rule", styles.rule) });
        case "table":
            return _jsx(Table, { table: block, ...shared });
    }
};
const ListItem = ({ item: { checked, blocks }, marker, ...shared }) => {
    const styles = useStyles();
    return (_jsxs(View, { role: "listitem", style: styles.item, children: [checked === null ? (_jsx(Text, { tone: "muted", tabular: true, style: shared.slot("marker", styles.marker), children: marker })) : (_jsx(View, { accessible: true, role: "img", "aria-label": checked ? "Done" : "Not done", style: [styles.task, checked && styles.taskDone], children: _jsx(CheckMark, { checked: checked, size: 12 }) })), _jsx(View, { style: styles.itemContent, children: _jsx(Blocks, { blocks: blocks, ...shared }) })] }));
};
/** The words of one block. They take their size and color from the text around them. */
const Inline = ({ nodes, isHeading = false, ...shared }) => {
    const { theme } = useTheme();
    const styles = useStyles();
    const { slot } = shared;
    return nodes.map((node, index) => {
        if (node.type === "text")
            return _jsx(Fragment, { children: node.text }, index);
        if (node.type === "code")
            return (_jsx(NativeText, { style: applyFont(theme, slot("inlineCode", styles.inlineCode), "mono"), children: node.text }, index));
        const children = (_jsx(Inline, { nodes: node.children, isHeading: isHeading, ...shared }));
        if (node.type === "link") {
            const addressProps = getAddressProps(node.href, shared);
            if (!addressProps)
                return _jsx(Fragment, { children: children }, index);
            return (_jsx(NativeText, { ...addressProps, style: slot("link", styles.link), children: children }, index));
        }
        const markStyle = node.type !== "strong"
            ? styles[node.type]
            : !isHeading &&
                getFontStyle(theme, theme.typography.body.face ?? "sans", "700");
        return (_jsx(NativeText, { style: markStyle, children: children }, index));
    });
};
/** What makes words a link, or null when they stay words. */
const getAddressProps = (href, { links, onLinkPress, onAskLink }) => {
    const isAppPath = getAppPath(href) !== null;
    if (links === "none" || (isAppPath && !onLinkPress))
        return null;
    const isAsking = links === "confirm" && !isAppPath;
    if (isAsking && Platform.OS === "web")
        return {
            // Without an `href`, no other click can open it either, such as a middle click.
            role: "link",
            onPress: (event) => {
                // The words may stand inside a link of the app's own.
                event.preventDefault();
                // The end of a drag over the words is a click too. It only selects them.
                if (getBrowserWindow()?.getSelection()?.toString())
                    return;
                onAskLink(href);
            },
            ...webProps({
                onKeyDown: (event) => {
                    if (event.key !== "Enter" || event.repeat)
                        return;
                    event.preventDefault();
                    event.stopPropagation();
                    onAskLink(href);
                },
            }),
        };
    const onPress = isAsking
        ? () => onAskLink(href)
        : onLinkPress && (() => onLinkPress(href));
    if (Platform.OS === "web")
        return {
            ...getLinkProps({ href, onPress }),
            hrefAttrs: isAppPath
                ? undefined
                : {
                    rel: "noopener noreferrer",
                    // An email address opens a mail app, which would leave an empty tab.
                    target: isMailLink(href) ? undefined : "_blank",
                },
        };
    return {
        role: "link",
        // A phone without a mail app says no. There is nothing else to try.
        onPress: onPress ?? (() => void Linking.openURL(href).catch(() => { })),
    };
};
const CodeBlock = ({ language, text, slot, }) => {
    const styles = useStyles();
    const { canCopy, copyText } = useClipboard();
    const [state, setState] = useState("idle");
    useEffect(() => {
        if (state === "idle")
            return;
        const timer = setTimeout(() => setState("idle"), 2000);
        return () => clearTimeout(timer);
    }, [state]);
    return (_jsxs(View, { style: slot("codeBlock", styles.codeBlock), children: [(language !== "" || canCopy) && (_jsxs(View, { style: slot("codeHeader", styles.codeHeader), children: [_jsx(Text, { variant: "caption", tone: "muted", style: styles.language, children: language }), canCopy && (_jsx(Button, { size: "sm", variant: "ghost", leftIcon: state === "copied" ? Check : Copy, onPress: () => void copyText(text).then((copied) => setState(copied ? "copied" : "failed")), children: { idle: "Copy", copied: "Copied", failed: "Could not copy" }[state] }))] })), _jsx(ScrollView, { horizontal: true, contentContainerStyle: styles.code, children: _jsx(Text, { variant: "mono", selectable: true, style: slot("codeText", styles.codeText), children: text }) })] }));
};
const toNumber = (value) => (typeof value === "number" ? value : 0);
const isBoldWeight = (weight) => weight === "bold" || Number(weight) >= 600;
const isMonoFont = (family = "") => /mono|code|courier|consol|menlo/i.test(family);
/** The numbers the layout needs, from the styles the table really gets. */
const useTableMetrics = (slot) => {
    const { theme, typeScale } = useTheme();
    const styles = useStyles();
    const getText = (style, isTabular) => {
        const font = applyFont(theme, style, pickFace(theme, "sans", isTabular));
        const text = StyleSheet.flatten(font) ?? {};
        return {
            fontSize: toNumber(text.fontSize) || 14,
            letterSpacing: toNumber(text.letterSpacing),
            isMono: isMonoFont(text.fontFamily),
            // Before the font has its say, which may name a bold file instead.
            isBold: isBoldWeight(StyleSheet.flatten(style)?.fontWeight),
            isUppercase: text.textTransform === "uppercase",
        };
    };
    const getCellText = (isTabular) => {
        const { face, ...type } = typeScale.control;
        return getText([face && { fontFamily: face }, type, slot("tableCellText")], isTabular);
    };
    const { face, ...label } = typeScale.label;
    const cell = StyleSheet.flatten(slot("tableCell", styles.tableCell)) ?? {};
    const table = StyleSheet.flatten(slot("table", styles.table)) ?? {};
    const { padding, paddingHorizontal = padding } = cell;
    return {
        headerText: getText([
            face && { fontFamily: face },
            label,
            slot("tableHeaderText", styles.tableHeaderText),
        ], false),
        cellText: getCellText(false),
        numberText: getCellText(true),
        cellPadding: toNumber(cell.paddingLeft ?? paddingHorizontal) +
            toNumber(cell.paddingRight ?? paddingHorizontal),
        frame: 2 * toNumber(table.borderWidth),
    };
};
const getBackground = (style) => StyleSheet.flatten(style)?.backgroundColor;
/** Colors on top of each other, for a cell that nothing may shine through. */
const layerColors = (...colors) => webStyle({
    backgroundImage: colors
        .filter((color) => typeof color === "string")
        .map((color) => `linear-gradient(${color}, ${color})`)
        .join(", "),
});
const alignItems = {
    left: "flex-start",
    center: "center",
    right: "flex-end",
};
/** Wraps its cells to fit. A table too wide even then scrolls sideways. */
const Table = ({ table, ...shared }) => {
    const styles = useStyles();
    const { slot, selectable, renderTableCell } = shared;
    const { header, rows } = table;
    const metrics = useTableMetrics(slot);
    const numeric = useMemo(() => getNumericColumns(table), [table]);
    const aligns = header.map((_, column) => table.align[column] ?? (numeric[column] ? "right" : "left"));
    const ownCells = renderTableCell &&
        rows.map((cells, row) => cells.map((cell, column) => renderTableCell({
            text: toPlainText(cell).trim(),
            row,
            column,
            header: toPlainText(header[column] ?? []).trim(),
            align: aligns[column] ?? "left",
        })));
    const { columns, minWidth } = getMarkdownTableLayout({
        table,
        numeric,
        isOwnCell: (row, column) => ownCells?.[row]?.[column] !== undefined,
        ...metrics,
    });
    const [width, setWidth] = useState(null);
    const overflows = width !== null && width > 0 && width < minWidth;
    const pinnedWidth = columns[0]?.min ?? 0;
    // The first column names the row, so it stays. A very wide one would hide the others.
    const isPinned = isWeb && overflows && columns.length > 1 && pinnedWidth <= width * 0.6;
    const { fadeStyle, scrollProps } = useScrollFade(isPinned ? pinnedWidth : 0);
    const tableStyle = slot("table", [
        styles.table,
        isPinned && styles.pinnedTable,
    ]);
    const headerStyle = slot("tableHeader", [styles.row, styles.tableHeader]);
    const renderRow = (cells, row) => cells.map((cell, column) => {
        const { min, natural } = columns[column];
        const align = aligns[column] ?? "left";
        const isHeader = row === null;
        const own = isHeader ? undefined : ownCells?.[row]?.[column];
        const isOwnText = typeof own === "string" || typeof own === "number";
        const cellStyle = slot("tableCell", [
            styles.tableCell,
            {
                flexBasis: natural,
                flexGrow: natural,
                // Shares out what is missing by how much each column can give. Browsers do
                // not shrink all the way when these add up to less than 1.
                flexShrink: ((natural - min) / natural) * 1000,
                minWidth: min,
            },
        ]);
        return (_jsx(View, { role: isHeader ? "columnheader" : "cell", style: [
                cellStyle,
                isPinned &&
                    column === 0 && [
                    styles.pinnedCell,
                    layerColors(getBackground(cellStyle), isHeader && getBackground(headerStyle), getBackground(tableStyle)),
                ],
            ], children: own === undefined || isOwnText ? (_jsx(Text, { variant: isHeader ? "label" : "control", align: align, tabular: !isHeader && numeric[column], selectable: selectable, style: isHeader
                    ? slot("tableHeaderText", styles.tableHeaderText)
                    : slot("tableCellText"), children: isOwnText ? own : _jsx(Inline, { nodes: cell, ...shared }) })) : (_jsx(View, { style: { alignItems: alignItems[align] }, children: own })) }, column));
    });
    return (_jsx(ScrollView, { ...scrollProps, onLayout: (event) => {
            setWidth(event.nativeEvent.layout.width);
            scrollProps.onLayout(event);
        }, style: [styles.tableScroll, fadeStyle], contentContainerStyle: isWeb || width === null
            ? { minWidth, width: "100%" }
            : { width: Math.max(minWidth, width) }, testID: "markdown-table", children: _jsxs(View, { role: "table", style: tableStyle, children: [_jsx(View, { role: "row", style: headerStyle, children: renderRow(header, null) }), rows.map((row, index) => (_jsx(View, { role: "row", style: [styles.row, index > 0 && styles.rowBorder], children: renderRow(row, index) }, index)))] }) }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing, typography }) => ({
    blocks: { gap: spacing.md },
    smallHeading: { fontWeight: "600" },
    emphasis: { fontStyle: "italic" },
    strike: { textDecorationLine: "line-through" },
    link: { color: colors.accentText, textDecorationLine: "underline" },
    inlineCode: {
        backgroundColor: colors.surfaceHover,
        borderRadius: radii.sm,
        ...webStyle({ fontSize: "0.9em", paddingInline: 4 }),
    },
    quote: {
        borderLeftColor: colors.borderStrong,
        borderLeftWidth: 2,
        paddingLeft: spacing.md,
    },
    rule: { backgroundColor: colors.border, height: borders.width },
    list: { gap: spacing.xs },
    item: { flexDirection: "row", gap: spacing.sm },
    itemContent: { flex: 1, gap: spacing.xs, minWidth: 0 },
    marker: { minWidth: 16, textAlign: "right" },
    task: {
        alignItems: "center",
        borderColor: colors.controlBorder,
        borderRadius: radii.sm,
        borderWidth: borders.width,
        height: 16,
        justifyContent: "center",
        // Centers it on the first line.
        marginTop: (typography.body.lineHeight - 16) / 2,
        width: 16,
    },
    taskDone: { borderColor: colors.accent },
    codeBlock: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        overflow: "hidden",
    },
    codeHeader: {
        alignItems: "center",
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
        flexDirection: "row",
        paddingLeft: spacing.md,
        paddingRight: spacing.xs,
        paddingVertical: spacing.xxs,
    },
    language: { flex: 1 },
    code: { padding: spacing.md },
    codeText: webStyle({ whiteSpace: "pre" }),
    tableScroll: { flexGrow: 0 },
    table: {
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        overflow: "hidden",
        // Follows the scroll box and not its longest lines, so that cells wrap.
        width: "100%",
    },
    row: { flexDirection: "row" },
    rowBorder: {
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
    },
    tableHeader: {
        backgroundColor: colors.surfaceSubtle,
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
    },
    tableHeaderText: { fontWeight: "600" },
    pinnedTable: {
        backgroundColor: colors.surface,
        // With `hidden`, the first column would stick to the table instead.
        ...webStyle({ overflow: "clip" }),
    },
    pinnedCell: {
        backgroundColor: colors.surface,
        ...webStyle({ left: 0, position: "sticky", zIndex: 1 }),
    },
    tableCell: {
        justifyContent: "center",
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
    },
}));
