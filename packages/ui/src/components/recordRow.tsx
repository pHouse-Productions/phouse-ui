import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import ChevronsUpDown from "lucide-react-native/icons/chevrons-up-down";
import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type ViewStyle,
} from "react-native";
import { InsidePressableContext } from "../platform/InsidePressable";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { webProps, webStyle } from "../platform/web";
import { splitIconStyle, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { textSize } from "../tokens/scales";
import {
  alignmentOf,
  cellText,
  getTitleColumn,
  isTabular,
  type RecordColumn,
} from "./recordColumn";
import type { SortState } from "./recordQuery";
import { SelectBox } from "./recordTableParts";
import { rowFocusMark, type RowNavigation } from "./useRowNavigation";
import { opensElsewhere } from "./sideMenuModel";
import { Text } from "./Text";

/** How far each level of `getRowDepth` moves the first cell to the right. */
export const indentStep = 20;

/** The room a row's box takes. Its press area reaches further on phones. */
export const getSelectWidth = (touch: boolean) => (touch ? 32 : 28);

/** Bare words crash outside a `Text` on phones, so they get one. */
export const isWords = (node: ReactNode): node is string | number =>
  typeof node === "string" || typeof node === "number";

export const HeaderCell = <Row,>({
  column,
  cell,
  sort,
  slot,
  onSort,
}: {
  column: RecordColumn<Row>;
  cell: ViewStyle;
  sort: SortState | null;
  slot: SlotResolver<"RecordTable">;
  onSort: () => void;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, 0);
  const direction = sort?.key === column.key ? sort.direction : null;
  const right = alignmentOf(column) === "right";
  const label = (
    <Text
      variant="caption"
      numberOfLines={1}
      style={slot("headerText", [
        styles.headerText,
        { color: direction || hovered ? colors.text : colors.textMuted },
      ])}
    >
      {column.header}
    </Text>
  );
  // The arrow follows a custom header text color.
  const inkFallback = direction ? colors.text : colors.textSubtle;
  const { color: ink } = splitIconStyle(
    slot("headerText", { color: inkFallback }),
    inkFallback,
  );
  const Icon = direction
    ? direction === "asc"
      ? ArrowUp
      : ArrowDown
    : ChevronsUpDown;
  return (
    <View
      {...webProps({
        "aria-sort": direction
          ? direction === "asc"
            ? "ascending"
            : "descending"
          : undefined,
      })}
      role="columnheader"
      style={slot("headerCell", [styles.headerCell, cell])}
    >
      {column.sortable === false ? (
        label
      ) : (
        <Pressable
          {...interactionProps}
          role="button"
          aria-label={`Sort by ${column.header}`}
          onPress={onSort}
          style={[
            styles.headerButton,
            right && styles.headerButtonRight,
            focusRing,
          ]}
        >
          {label}
          <Icon size={12} color={ink} strokeWidth={2.25} />
        </Pressable>
      )}
    </View>
  );
};

export type RowProps<Row> = {
  row: Row;
  columns: readonly RecordColumn<Row>[];
  index: number;
  label: string | undefined;
  active: boolean;
  selected: boolean;
  slot: SlotResolver<"RecordTable">;
  onPress?: (row: Row) => void;
  /** Makes the part that opens the row a real link. Web only. */
  href?: string;
  /** How far the row sits under its parent. 0 for a row of its own. */
  depth: number;
  /** Ticks or unticks the row. Undefined when rows have no box. */
  onToggle?: () => void;
  rowActions?: (row: Row) => ReactNode;
  navigation: RowNavigation;
};

/** Lets a row that nothing opens take the focus, so the arrow keys work there too. */
export const getRowFocus = (
  { hasKeys, isTabStop }: RowNavigation,
  { onFocus, onBlur }: ReturnType<typeof useInteraction>["interactionProps"],
) =>
  hasKeys && {
    ...rowFocusMark,
    tabIndex: isTabStop ? (0 as const) : (-1 as const),
    onFocus: (event: { target: unknown; currentTarget: unknown }) => {
      // A button in the row draws its own ring.
      if (event.target === event.currentTarget) onFocus(event);
    },
    onBlur,
  };

/**
 * What a press on a row does, or undefined when nothing opens it. A link leaves
 * modified clicks to the browser, and every click when there is no `onPress`.
 */
export const getOpener = <Row,>({
  row,
  href,
  onPress,
}: Pick<RowProps<Row>, "row" | "href" | "onPress">) => {
  if (href === undefined) return onPress && { onPress: () => onPress(row) };
  return {
    href,
    role: "link" as const,
    onPress: (event: GestureResponderEvent) => {
      if (!onPress || opensElsewhere(event as object)) return;
      event.preventDefault();
      onPress(row);
    },
  };
};

/** Marks the open row for screen readers. */
export const currentRow = (active: boolean) =>
  webProps({ "aria-current": active ? "true" : undefined });

/** Custom content, or the value as text. Bare words from `render` are text too. */
const Cell = <Row,>({
  column,
  columns,
  row,
  slot,
}: {
  column: RecordColumn<Row>;
  columns: readonly RecordColumn<Row>[];
  row: Row;
  slot: SlotResolver<"RecordTable">;
}) => {
  const styles = useStyles();
  const custom = column.render?.(row);
  if (custom !== undefined && !isWords(custom)) return custom;
  const leads = column === columns[0] || column === getTitleColumn(columns);
  const { emphasis = leads ? "strong" : "muted" } = column;
  return (
    <Text
      numberOfLines={1}
      tone={emphasis === "muted" ? "muted" : "default"}
      tabular={isTabular(column)}
      style={slot("cellText", [
        styles.cellText,
        emphasis === "strong" && styles.cellStrong,
      ])}
    >
      {custom ?? cellText(column, row)}
    </Text>
  );
};

export const TableRow = <Row,>({
  row,
  columns,
  index,
  label,
  active,
  selected,
  slot,
  onPress,
  href,
  depth,
  onToggle,
  rowActions,
  rowActionsWidth,
  layoutOf,
  endsFrame = false,
  navigation,
}: RowProps<Row> & {
  rowActionsWidth: number;
  /** Nothing comes after it, so its fill follows the frame's round corners. */
  endsFrame?: boolean;
  layoutOf: (column: RecordColumn<Row>) => ViewStyle;
}) => {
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
  const rowStyle = slot(
    [
      "row",
      index % 2 === 1 && !active && !selected && "rowAlternate",
      isHovered && "rowHovered",
      selected && "rowSelected",
      active && "rowActive",
    ],
    [
      styles.row,
      touch && opener !== undefined && styles.rowTouch,
      index === 0 && styles.rowFirst,
      endsFrame && styles.rowLast,
      isHovered && styles.rowHovered,
      selected && styles.rowSelected,
      active && styles.rowActive,
      frameRef && styles.rowReveal,
      (!isSplit || rowFocus) && focusRing,
    ],
  );
  const title = getTitleColumn(columns);
  const cells = columns.map((column) => {
    const content = (
      <Cell column={column} columns={columns} row={row} slot={slot} />
    );
    return (
      <View
        key={column.key}
        role="cell"
        style={slot("cell", [styles.cell, layoutOf(column)])}
      >
        {depth > 0 && column === title ? (
          // Inside the cell, so the column keeps its width and its place.
          <View
            style={[styles.indent, { paddingLeft: depth * indentStep }]}
            testID="record-indent"
          >
            {content}
          </View>
        ) : (
          content
        )}
      </View>
    );
  });
  const pressableCells = (
    <InsidePressableContext.Provider value>
      {cells}
    </InsidePressableContext.Provider>
  );
  if (!isSplit) {
    // The link fills the row, which stays a row for screen readers.
    if (opener && "href" in opener)
      return (
        <View
          {...currentRow(active)}
          ref={frameRef}
          role="row"
          style={frameRef && styles.rowReveal}
        >
          <Pressable
            {...interactionProps}
            {...openerMark}
            {...opener}
            aria-label={label}
            style={rowStyle}
            testID="record-open"
          >
            {pressableCells}
          </Pressable>
        </View>
      );
    return opener ? (
      <Pressable
        {...interactionProps}
        {...currentRow(active)}
        {...openerMark}
        {...opener}
        ref={frameRef}
        role="row"
        aria-label={label}
        style={rowStyle}
      >
        {pressableCells}
      </Pressable>
    ) : (
      <View
        {...currentRow(active)}
        {...rowFocus}
        ref={frameRef}
        role="row"
        aria-label={label}
        style={rowStyle}
      >
        {cells}
      </View>
    );
  }
  // Keeps the columns under their headers in a theme with its own gap.
  const { gap } = StyleSheet.flatten(rowStyle) ?? {};
  return (
    <View
      {...currentRow(active)}
      {...rowFocus}
      ref={frameRef}
      role="row"
      aria-selected={onToggle ? selected : undefined}
      style={rowStyle}
    >
      {onToggle && (
        <View role="cell" style={styles.selectCell}>
          <SelectBox
            checked={selected}
            label={`Select ${label ?? `row ${index + 1}`}`}
            slot={slot}
            onToggle={onToggle}
            testID="select-row"
          />
        </View>
      )}
      {opener ? (
        <Pressable
          {...interactionProps}
          {...openerMark}
          {...opener}
          aria-label={label}
          style={[styles.rowPress, { gap }, focusRing]}
          testID="record-open"
        >
          {pressableCells}
        </Pressable>
      ) : (
        cells
      )}
      {rowActions && (
        <View
          role="cell"
          style={slot("rowActions", [
            styles.rowActions,
            { width: rowActionsWidth },
          ])}
        >
          {rowActions(row)}
        </View>
      )}
    </View>
  );
};

/** One total. Bare words and numbers line up with the digits above them. */
export const TotalText = ({
  children,
  slot,
}: {
  children: ReactNode;
  slot: SlotResolver<"RecordTable">;
}) => {
  const styles = useStyles();
  return isWords(children) ? (
    <Text
      numberOfLines={1}
      tabular
      style={slot("summaryText", [styles.cellText, styles.summaryText])}
    >
      {children}
    </Text>
  ) : (
    children
  );
};

/** The totals, under the columns they add up. */
export const SummaryRow = <Row,>({
  columns,
  values,
  slot,
  hasSelect,
  rowActionsWidth,
  layoutOf,
  endsFrame = false,
}: {
  columns: readonly RecordColumn<Row>[];
  values: Readonly<Record<string, ReactNode>>;
  slot: SlotResolver<"RecordTable">;
  hasSelect: boolean;
  /** Null when rows have no actions. */
  rowActionsWidth: number | null;
  /** Nothing comes after it, so its fill follows the frame's round corners. */
  endsFrame?: boolean;
  layoutOf: (column: RecordColumn<Row>) => ViewStyle;
}) => {
  const styles = useStyles();
  const { touch } = useResponsive();
  const title = getTitleColumn(columns);
  return (
    <View
      role="row"
      style={slot(
        ["row", "summaryRow"],
        [styles.row, styles.summaryRow, endsFrame && styles.rowLast],
      )}
      testID="record-totals"
    >
      {hasSelect && (
        <View role="cell" style={{ width: getSelectWidth(touch) }} />
      )}
      {columns.map((column) => (
        <View
          key={column.key}
          role={column === title ? "rowheader" : "cell"}
          style={slot("cell", [styles.cell, layoutOf(column)])}
        >
          <TotalText slot={slot}>{values[column.key]}</TotalText>
        </View>
      ))}
      {rowActionsWidth !== null && (
        <View role="cell" style={{ width: rowActionsWidth }} />
      )}
    </View>
  );
};

const sum = (...values: unknown[]) =>
  values.reduce<number>(
    (total, value) => total + (typeof value === "number" ? value : 0),
    0,
  );

/** Room that a row and its cells take besides their content, in any theme. */
export const useRowMetrics = (slot: SlotResolver<"RecordTable">) => {
  const styles = useStyles();
  const sides = (style: ViewStyle) => {
    const across = style.paddingHorizontal ?? style.padding;
    const border = style.borderWidth;
    return sum(
      style.paddingLeft ?? across,
      style.paddingRight ?? across,
      style.borderLeftWidth ?? border,
      style.borderRightWidth ?? border,
    );
  };
  const row = StyleSheet.flatten(slot("row", styles.row)) ?? {};
  const cell = StyleSheet.flatten(slot("cell", styles.cell)) ?? {};
  return { gap: sum(row.gap), padding: sides(row), cellPadding: sides(cell) };
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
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
  },
);
