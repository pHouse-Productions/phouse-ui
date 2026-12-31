import Check from "lucide-react-native/icons/check";
import Copy from "lucide-react-native/icons/copy";
import { Fragment, useContext, useEffect, useMemo, useState } from "react";
import {
  Linking,
  Platform,
  Text as NativeText,
  ScrollView,
  View,
  type StyleProp,
  type TextStyle,
} from "react-native";
import { useClipboard } from "../platform/clipboard";
import { webStyle } from "../platform/web";
import { applyFont, getFontStyle } from "../theme/fonts";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { Button } from "./Button";
import { CheckMark } from "./CheckMark";
import { getLinkProps } from "./linkProps";
import { MarkdownConfigContext, type MarkdownConfig } from "./markdownConfig";
import {
  parseMarkdown,
  toPlainText,
  type MarkdownBlock,
  type MarkdownInline,
  type MarkdownItem,
} from "./markdownModel";
import { useScrollFade } from "./ScrollRow";
import { Heading, Text } from "./Text";

/** `onLinkPress` and `prepare` win over the ones on `UIProvider`. */
export type MarkdownViewProps = SlotProps<"MarkdownView"> &
  MarkdownConfig & {
    /** The Markdown. Nothing shows while it is empty. */
    value: string | null | undefined;
    testID?: string;
  };

type Shared = {
  slot: SlotResolver<"MarkdownView">;
  onLinkPress: MarkdownViewProps["onLinkPress"];
};

/** Shows Markdown as text and views. It never runs or draws HTML. */
export const MarkdownView = ({
  value,
  onLinkPress: ownLinkPress,
  prepare: ownPrepare,
  testID,
  styles: slotStyles,
  style,
}: MarkdownViewProps) => {
  const styles = useStyles();
  const slot = useSlots("MarkdownView", slotStyles);
  const config = useContext(MarkdownConfigContext);
  const onLinkPress = ownLinkPress ?? config?.onLinkPress;
  const prepare = ownPrepare ?? config?.prepare;
  const blocks = useMemo(
    () => parseMarkdown(value && prepare ? prepare(value) : (value ?? "")),
    [value, prepare],
  );
  if (blocks.length === 0) return null;
  return (
    <View testID={testID} style={slot("root", styles.blocks, style)}>
      <Blocks blocks={blocks} slot={slot} onLinkPress={onLinkPress} />
    </View>
  );
};

const Blocks = ({
  blocks,
  ...shared
}: Shared & { blocks: readonly MarkdownBlock[] }) =>
  blocks.map((block, index) => (
    // Blocks have no identity of their own, and hold no state worth keeping.
    <Block key={index} block={block} {...shared} />
  ));

const Block = ({ block, ...shared }: Shared & { block: MarkdownBlock }) => {
  const styles = useStyles();
  const { slot } = shared;
  switch (block.type) {
    case "heading":
      return (
        <Heading
          level={block.level}
          style={slot("heading", block.level === 4 && styles.smallHeading)}
        >
          <Inline nodes={block.children} isHeading {...shared} />
        </Heading>
      );
    case "paragraph":
      return (
        <Text style={slot("text")}>
          <Inline nodes={block.children} {...shared} />
        </Text>
      );
    case "code":
      return <CodeBlock {...block} slot={slot} />;
    case "quote":
      return (
        <View style={slot("quote", [styles.blocks, styles.quote])}>
          <Blocks blocks={block.blocks} {...shared} />
        </View>
      );
    case "list":
      return (
        <View role="list" style={styles.list}>
          {block.items.map((item, index) => (
            <ListItem
              key={index}
              item={item}
              marker={block.start === null ? "•" : `${block.start + index}.`}
              {...shared}
            />
          ))}
        </View>
      );
    case "rule":
      return <View role="separator" style={slot("rule", styles.rule)} />;
    case "table":
      return <Table table={block} {...shared} />;
  }
};

const ListItem = ({
  item: { checked, blocks },
  marker,
  ...shared
}: Shared & { item: MarkdownItem; marker: string }) => {
  const styles = useStyles();
  return (
    <View role="listitem" style={styles.item}>
      {checked === null ? (
        <Text tone="muted" tabular style={shared.slot("marker", styles.marker)}>
          {marker}
        </Text>
      ) : (
        <View
          accessible
          role="img"
          aria-label={checked ? "Done" : "Not done"}
          style={[styles.task, checked && styles.taskDone]}
        >
          <CheckMark checked={checked} size={12} />
        </View>
      )}
      <View style={styles.itemContent}>
        <Blocks blocks={blocks} {...shared} />
      </View>
    </View>
  );
};

/** The words of one block. They take their size and color from the text around them. */
const Inline = ({
  nodes,
  isHeading = false,
  ...shared
}: Shared & {
  nodes: readonly MarkdownInline[];
  /** A heading is bold already, in a font of its own. */
  isHeading?: boolean;
}) => {
  const { theme } = useTheme();
  const styles = useStyles();
  const { slot, onLinkPress } = shared;
  return nodes.map((node, index) => {
    if (node.type === "text")
      return <Fragment key={index}>{node.text}</Fragment>;
    if (node.type === "code")
      return (
        <NativeText
          key={index}
          style={applyFont(
            theme,
            slot("inlineCode", styles.inlineCode),
            "mono",
          )}
        >
          {node.text}
        </NativeText>
      );
    const children = (
      <Inline nodes={node.children} isHeading={isHeading} {...shared} />
    );
    if (node.type === "link")
      return (
        <NativeText
          key={index}
          {...getAddressProps(node.href, onLinkPress)}
          style={slot("link", styles.link)}
        >
          {children}
        </NativeText>
      );
    const markStyle: StyleProp<TextStyle> =
      node.type !== "strong"
        ? styles[node.type]
        : !isHeading &&
          getFontStyle(theme, theme.typography.body.face ?? "sans", "700");
    return (
      <NativeText key={index} style={markStyle}>
        {children}
      </NativeText>
    );
  });
};

const getAddressProps = (
  href: string,
  onLinkPress: MarkdownViewProps["onLinkPress"],
): object => {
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
    onPress: onPress ?? (() => void Linking.openURL(href).catch(() => {})),
  };
};

const CodeBlock = ({
  language,
  text,
  slot,
}: {
  language: string;
  text: string;
  slot: Shared["slot"];
}) => {
  const styles = useStyles();
  const { canCopy, copyText } = useClipboard();
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);
  return (
    <View style={slot("codeBlock", styles.codeBlock)}>
      {(language !== "" || canCopy) && (
        <View style={slot("codeHeader", styles.codeHeader)}>
          <Text variant="caption" tone="muted" style={styles.language}>
            {language}
          </Text>
          {canCopy && (
            <Button
              size="sm"
              variant="ghost"
              leftIcon={state === "copied" ? Check : Copy}
              onPress={() =>
                void copyText(text).then((copied) =>
                  setState(copied ? "copied" : "failed"),
                )
              }
            >
              {
                { idle: "Copy", copied: "Copied", failed: "Could not copy" }[
                  state
                ]
              }
            </Button>
          )}
        </View>
      )}
      <ScrollView horizontal contentContainerStyle={styles.code}>
        <Text
          variant="mono"
          selectable
          style={slot("codeText", styles.codeText)}
        >
          {text}
        </Text>
      </ScrollView>
    </View>
  );
};

/** Room for the longest cell, up to a width where words wrap instead. */
const getColumnWidth = (cells: readonly (readonly MarkdownInline[])[]) => {
  const longest = Math.max(...cells.map((cell) => toPlainText(cell).length));
  return Math.min(280, Math.max(72, longest * 8 + 24));
};

const Table = ({
  table: { align, header, rows },
  ...shared
}: Shared & { table: Extract<MarkdownBlock, { type: "table" }> }) => {
  const styles = useStyles();
  const { slot } = shared;
  const { fadeStyle, scrollProps } = useScrollFade();
  // Every row uses the same widths, so the columns line up without a real table.
  const columns = header.map((cell, column) => ({
    textAlign: align[column],
    width: getColumnWidth([cell, ...rows.map((row) => row[column] ?? [])]),
  }));
  const renderRow = (cells: MarkdownInline[][], isHeader: boolean) =>
    cells.map((cell, column) => {
      const { width, textAlign } = columns[column]!;
      return (
        <View
          key={column}
          role={isHeader ? "columnheader" : "cell"}
          style={slot("tableCell", [
            styles.tableCell,
            { flexBasis: width, flexGrow: width },
          ])}
        >
          <Text
            variant={isHeader ? "label" : "control"}
            align={textAlign}
            style={isHeader && styles.tableHeaderText}
          >
            <Inline nodes={cell} {...shared} />
          </Text>
        </View>
      );
    });
  return (
    <ScrollView
      {...scrollProps}
      style={[styles.tableScroll, fadeStyle]}
      contentContainerStyle={styles.tableContent}
    >
      <View role="table" style={slot("table", styles.table)}>
        <View
          role="row"
          style={slot("tableHeader", [styles.row, styles.tableHeader])}
        >
          {renderRow(header, true)}
        </View>
        {rows.map((row, index) => (
          <View
            key={index}
            role="row"
            style={[styles.row, index > 0 && styles.rowBorder]}
          >
            {renderRow(row, false)}
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, radii, spacing, typography }) => ({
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
  }),
);
