import Check from "lucide-react-native/icons/check";
import Copy from "lucide-react-native/icons/copy";
import {
  Fragment,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  Linking,
  Platform,
  Text as NativeText,
  ScrollView,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useClipboard } from "../platform/clipboard";
import { getBrowserWindow, isWeb, webProps, webStyle } from "../platform/web";
import { applyFont, getFontStyle, pickFace } from "../theme/fonts";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { Button } from "./Button";
import { CheckMark } from "./CheckMark";
import { getLinkProps } from "./linkProps";
import {
  MarkdownConfigContext,
  type MarkdownConfig,
  type MarkdownLinks,
} from "./markdownConfig";
import { isMailLink } from "./markdownLink";
import { MarkdownLinkDialog } from "./MarkdownLinkDialog";
import {
  getAppPath,
  parseMarkdown,
  toPlainText,
  type MarkdownBlock,
  type MarkdownInline,
  type MarkdownItem,
  type MarkdownTable,
} from "./markdownModel";
import {
  getMarkdownTableLayout,
  getNumericColumns,
  type MarkdownTableCell,
  type TextMetrics,
} from "./markdownTable";
import { useScrollFade } from "./ScrollRow";
import { Heading, Text } from "./Text";

/** `onLinkPress`, `links` and `prepare` win over the ones on `UIProvider`. */
export type MarkdownViewProps = SlotProps<"MarkdownView"> &
  MarkdownConfig & {
    /** The Markdown. Nothing shows while it is empty. */
    value: string | null | undefined;
    /**
     * Lets people select the words. On by default. Code can always be selected, and
     * links still open on a press.
     */
    selectable?: boolean;
    /**
     * Draws a table cell your own way, such as a status as a `Badge`. Return undefined
     * for the usual text. Its column gets room for the cell's words on one line, with a
     * badge around them.
     */
    renderTableCell?: (cell: MarkdownTableCell) => ReactNode;
    testID?: string;
  };

type Shared = Pick<MarkdownViewProps, "onLinkPress" | "renderTableCell"> & {
  slot: SlotResolver<"MarkdownView">;
  links: MarkdownLinks;
  selectable: boolean;
  /** Asks before it opens a link to somewhere else. */
  onAskLink: (href: string) => void;
};

/** Shows Markdown as text and views. It never runs or draws HTML. */
export const MarkdownView = ({
  value,
  onLinkPress: ownLinkPress,
  links: ownLinks,
  prepare: ownPrepare,
  selectable = true,
  renderTableCell,
  testID,
  styles: slotStyles,
  style,
}: MarkdownViewProps) => {
  const styles = useStyles();
  const slot = useSlots("MarkdownView", slotStyles);
  const config = useContext(MarkdownConfigContext);
  const onLinkPress = ownLinkPress ?? config?.onLinkPress;
  const links = ownLinks ?? config?.links ?? "all";
  const prepare = ownPrepare ?? config?.prepare;
  /** Stays after closing, so the dialog keeps its words while it leaves. */
  const [asked, setAsked] = useState<{ href: string; isOpen: boolean }>();
  const blocks = useMemo(
    () => parseMarkdown(value && prepare ? prepare(value) : (value ?? "")),
    [value, prepare],
  );
  if (blocks.length === 0) return null;
  return (
    <>
      <View testID={testID} style={slot("root", styles.blocks, style)}>
        <Blocks
          blocks={blocks}
          slot={slot}
          links={links}
          onLinkPress={onLinkPress}
          onAskLink={(href) => setAsked({ href, isOpen: true })}
          selectable={selectable}
          renderTableCell={renderTableCell}
        />
      </View>
      {asked && (
        <MarkdownLinkDialog
          href={asked.href}
          visible={asked.isOpen && links === "confirm"}
          onClose={() => setAsked({ ...asked, isOpen: false })}
        />
      )}
    </>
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
  const { slot, selectable } = shared;
  switch (block.type) {
    case "heading":
      return (
        <Heading
          level={block.level}
          selectable={selectable}
          style={slot("heading", block.level === 4 && styles.smallHeading)}
        >
          <Inline nodes={block.children} isHeading {...shared} />
        </Heading>
      );
    case "paragraph":
      return (
        <Text selectable={selectable} style={slot("text")}>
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
  const { slot } = shared;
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
    if (node.type === "link") {
      const addressProps = getAddressProps(node.href, shared);
      if (!addressProps) return <Fragment key={index}>{children}</Fragment>;
      return (
        <NativeText
          key={index}
          {...addressProps}
          style={slot("link", styles.link)}
        >
          {children}
        </NativeText>
      );
    }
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

/** What makes words a link, or null when they stay words. */
const getAddressProps = (
  href: string,
  { links, onLinkPress, onAskLink }: Shared,
): object | null => {
  const isAppPath = getAppPath(href) !== null;
  if (links === "none" || (isAppPath && !onLinkPress)) return null;
  const isAsking = links === "confirm" && !isAppPath;
  if (isAsking && Platform.OS === "web")
    return {
      // Without an `href`, no other click can open it either, such as a middle click.
      role: "link",
      onPress: (event: GestureResponderEvent) => {
        // The words may stand inside a link of the app's own.
        event.preventDefault();
        // The end of a drag over the words is a click too. It only selects them.
        if (getBrowserWindow()?.getSelection()?.toString()) return;
        onAskLink(href);
      },
      ...webProps({
        onKeyDown: (event) => {
          if (event.key !== "Enter" || event.repeat) return;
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

const toNumber = (value: unknown) => (typeof value === "number" ? value : 0);
const isBoldWeight = (weight: TextStyle["fontWeight"]) =>
  weight === "bold" || Number(weight) >= 600;
const isMonoFont = (family = "") =>
  /mono|code|courier|consol|menlo/i.test(family);

/** The numbers the layout needs, from the styles the table really gets. */
const useTableMetrics = (slot: Shared["slot"]) => {
  const { theme, typeScale } = useTheme();
  const styles = useStyles();
  const getText = (style: StyleProp<TextStyle>, isTabular: boolean) => {
    const font = applyFont(theme, style, pickFace(theme, "sans", isTabular));
    const text = StyleSheet.flatten(font) ?? {};
    return {
      fontSize: toNumber(text.fontSize) || 14,
      letterSpacing: toNumber(text.letterSpacing),
      isMono: isMonoFont(text.fontFamily),
      // Before the font has its say, which may name a bold file instead.
      isBold: isBoldWeight(StyleSheet.flatten(style)?.fontWeight),
      isUppercase: text.textTransform === "uppercase",
    } satisfies TextMetrics;
  };
  const getCellText = (isTabular: boolean) => {
    const { face, ...type } = typeScale.control;
    return getText(
      [face && { fontFamily: face }, type, slot("tableCellText")],
      isTabular,
    );
  };
  const { face, ...label } = typeScale.label;
  const cell = StyleSheet.flatten(slot("tableCell", styles.tableCell)) ?? {};
  const table = StyleSheet.flatten(slot("table", styles.table)) ?? {};
  const { padding, paddingHorizontal = padding } = cell;
  return {
    headerText: getText(
      [
        face && { fontFamily: face },
        label,
        slot("tableHeaderText", styles.tableHeaderText),
      ],
      false,
    ),
    cellText: getCellText(false),
    numberText: getCellText(true),
    cellPadding:
      toNumber(cell.paddingLeft ?? paddingHorizontal) +
      toNumber(cell.paddingRight ?? paddingHorizontal),
    frame: 2 * toNumber(table.borderWidth),
  };
};

const getBackground = (style: StyleProp<ViewStyle>) =>
  StyleSheet.flatten(style)?.backgroundColor;

/** Colors on top of each other, for a cell that nothing may shine through. */
const layerColors = (...colors: readonly unknown[]) =>
  webStyle({
    backgroundImage: colors
      .filter((color) => typeof color === "string")
      .map((color) => `linear-gradient(${color}, ${color})`)
      .join(", "),
  });

const alignItems = {
  left: "flex-start",
  center: "center",
  right: "flex-end",
} as const;

/** Wraps its cells to fit. A table too wide even then scrolls sideways. */
const Table = ({ table, ...shared }: Shared & { table: MarkdownTable }) => {
  const styles = useStyles();
  const { slot, selectable, renderTableCell } = shared;
  const { header, rows } = table;
  const metrics = useTableMetrics(slot);
  const numeric = useMemo(() => getNumericColumns(table), [table]);
  const aligns = header.map(
    (_, column) => table.align[column] ?? (numeric[column] ? "right" : "left"),
  );
  const ownCells =
    renderTableCell &&
    rows.map((cells, row) =>
      cells.map((cell, column) =>
        renderTableCell({
          text: toPlainText(cell).trim(),
          row,
          column,
          header: toPlainText(header[column] ?? []).trim(),
          align: aligns[column] ?? "left",
        }),
      ),
    );
  const { columns, minWidth } = getMarkdownTableLayout({
    table,
    numeric,
    isOwnCell: (row, column) => ownCells?.[row]?.[column] !== undefined,
    ...metrics,
  });
  const [width, setWidth] = useState<number | null>(null);
  const overflows = width !== null && width > 0 && width < minWidth;
  const pinnedWidth = columns[0]?.min ?? 0;
  // The first column names the row, so it stays. A very wide one would hide the others.
  const isPinned =
    isWeb && overflows && columns.length > 1 && pinnedWidth <= width * 0.6;
  const { fadeStyle, scrollProps } = useScrollFade(isPinned ? pinnedWidth : 0);
  const tableStyle = slot("table", [
    styles.table,
    isPinned && styles.pinnedTable,
  ]);
  const headerStyle = slot("tableHeader", [styles.row, styles.tableHeader]);
  const renderRow = (cells: MarkdownInline[][], row: number | null) =>
    cells.map((cell, column) => {
      const { min, natural } = columns[column]!;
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
      return (
        <View
          key={column}
          role={isHeader ? "columnheader" : "cell"}
          style={[
            cellStyle,
            isPinned &&
              column === 0 && [
                styles.pinnedCell,
                layerColors(
                  getBackground(cellStyle),
                  isHeader && getBackground(headerStyle),
                  getBackground(tableStyle),
                ),
              ],
          ]}
        >
          {own === undefined || isOwnText ? (
            <Text
              variant={isHeader ? "label" : "control"}
              align={align}
              tabular={!isHeader && numeric[column]}
              selectable={selectable}
              style={
                isHeader
                  ? slot("tableHeaderText", styles.tableHeaderText)
                  : slot("tableCellText")
              }
            >
              {isOwnText ? own : <Inline nodes={cell} {...shared} />}
            </Text>
          ) : (
            <View style={{ alignItems: alignItems[align] }}>{own}</View>
          )}
        </View>
      );
    });
  return (
    <ScrollView
      {...scrollProps}
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
        scrollProps.onLayout(event);
      }}
      style={[styles.tableScroll, fadeStyle]}
      contentContainerStyle={
        isWeb || width === null
          ? { minWidth, width: "100%" }
          : { width: Math.max(minWidth, width) }
      }
      testID="markdown-table"
    >
      <View role="table" style={tableStyle}>
        <View role="row" style={headerStyle}>
          {renderRow(header, null)}
        </View>
        {rows.map((row, index) => (
          <View
            key={index}
            role="row"
            style={[styles.row, index > 0 && styles.rowBorder]}
          >
            {renderRow(row, index)}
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
  }),
);
