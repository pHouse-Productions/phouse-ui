"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Check from "lucide-react-native/icons/check";
import Copy from "lucide-react-native/icons/copy";
import { Fragment, useContext, useEffect, useMemo, useState } from "react";
import { Linking, Platform, Text as NativeText, ScrollView, View, } from "react-native";
import { useClipboard } from "../platform/clipboard.js";
import { webStyle } from "../platform/web.js";
import { applyFont, getFontStyle } from "../theme/fonts.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { CheckMark } from "./CheckMark.js";
import { getLinkProps } from "./linkProps.js";
import { MarkdownConfigContext } from "./markdownConfig.js";
import { parseMarkdown, toPlainText, } from "./markdownModel.js";
import { useScrollFade } from "./ScrollRow.js";
import { Heading, Text } from "./Text.js";
/** Shows Markdown as text and views. It never runs or draws HTML. */
export const MarkdownView = ({ value, onLinkPress: ownLinkPress, prepare: ownPrepare, testID, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const slot = useSlots("MarkdownView", slotStyles);
    const config = useContext(MarkdownConfigContext);
    const onLinkPress = ownLinkPress ?? config?.onLinkPress;
    const prepare = ownPrepare ?? config?.prepare;
    const blocks = useMemo(() => parseMarkdown(value && prepare ? prepare(value) : (value ?? "")), [value, prepare]);
    if (blocks.length === 0)
        return null;
    return (_jsx(View, { testID: testID, style: slot("root", styles.blocks, style), children: _jsx(Blocks, { blocks: blocks, slot: slot, onLinkPress: onLinkPress }) }));
};
const Blocks = ({ blocks, ...shared }) => blocks.map((block, index) => (_jsx(Block, { block: block, ...shared }, index)));
const Block = ({ block, ...shared }) => {
    const styles = useStyles();
    const { slot } = shared;
    switch (block.type) {
        case "heading":
            return (_jsx(Heading, { level: block.level, style: slot("heading", block.level === 4 && styles.smallHeading), children: _jsx(Inline, { nodes: block.children, isHeading: true, ...shared }) }));
        case "paragraph":
            return (_jsx(Text, { style: slot("text"), children: _jsx(Inline, { nodes: block.children, ...shared }) }));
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
    const { slot, onLinkPress } = shared;
    return nodes.map((node, index) => {
        if (node.type === "text")
            return _jsx(Fragment, { children: node.text }, index);
        if (node.type === "code")
            return (_jsx(NativeText, { style: applyFont(theme, slot("inlineCode", styles.inlineCode), "mono"), children: node.text }, index));
        const children = (_jsx(Inline, { nodes: node.children, isHeading: isHeading, ...shared }));
        if (node.type === "link")
            return (_jsx(NativeText, { ...getAddressProps(node.href, onLinkPress), style: slot("link", styles.link), children: children }, index));
        const markStyle = node.type !== "strong"
            ? styles[node.type]
            : !isHeading &&
                getFontStyle(theme, theme.typography.body.face ?? "sans", "700");
        return (_jsx(NativeText, { style: markStyle, children: children }, index));
    });
};
const getAddressProps = (href, onLinkPress) => {
    const onPress = onLinkPress && (() => onLinkPress(href));
    if (Platform.OS === "web")
        return {
            ...getLinkProps({ href, onPress }),
            // An email address opens a mail app, which would leave an empty tab.
            hrefAttrs: {
                rel: "noopener noreferrer",
                target: /^mailto:/i.test(href) ? undefined : "_blank",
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
/** Room for the longest cell, up to a width where words wrap instead. */
const getColumnWidth = (cells) => {
    const longest = Math.max(...cells.map((cell) => toPlainText(cell).length));
    return Math.min(280, Math.max(72, longest * 8 + 24));
};
const Table = ({ table: { align, header, rows }, ...shared }) => {
    const styles = useStyles();
    const { slot } = shared;
    const { fadeStyle, scrollProps } = useScrollFade();
    // Every row uses the same widths, so the columns line up without a real table.
    const columns = header.map((cell, column) => ({
        textAlign: align[column],
        width: getColumnWidth([cell, ...rows.map((row) => row[column] ?? [])]),
    }));
    const renderRow = (cells, isHeader) => cells.map((cell, column) => {
        const { width, textAlign } = columns[column];
        return (_jsx(View, { role: isHeader ? "columnheader" : "cell", style: slot("tableCell", [
                styles.tableCell,
                { flexBasis: width, flexGrow: width },
            ]), children: _jsx(Text, { variant: isHeader ? "label" : "control", align: textAlign, style: isHeader && styles.tableHeaderText, children: _jsx(Inline, { nodes: cell, ...shared }) }) }, column));
    });
    return (_jsx(ScrollView, { ...scrollProps, style: [styles.tableScroll, fadeStyle], contentContainerStyle: styles.tableContent, children: _jsxs(View, { role: "table", style: slot("table", styles.table), children: [_jsx(View, { role: "row", style: slot("tableHeader", [styles.row, styles.tableHeader]), children: renderRow(header, true) }), rows.map((row, index) => (_jsx(View, { role: "row", style: [styles.row, index > 0 && styles.rowBorder], children: renderRow(row, false) }, index)))] }) }));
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
    tableContent: { minWidth: "100%" },
    table: {
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexGrow: 1,
        overflow: "hidden",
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
    tableCell: {
        flexShrink: 0,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
    },
}));
