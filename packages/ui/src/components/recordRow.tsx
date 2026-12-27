import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import ChevronsUpDown from "lucide-react-native/icons/chevrons-up-down";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { InsidePressableContext } from "../platform/InsidePressable";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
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
import { Text } from "./Text";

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
  /** Ticks or unticks the row. Undefined when rows have no box. */
  onToggle?: () => void;
  rowActions?: (row: Row) => ReactNode;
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
  onToggle,
  rowActions,
  rowActionsWidth,
  layoutOf,
}: RowProps<Row> & {
  rowActionsWidth: number;
  layoutOf: (column: RecordColumn<Row>) => ViewStyle;
}) => {
  const styles = useStyles();
  const { touch } = useResponsive();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  // The box and the actions need a place beside the part that opens the row.
  const isSplit = onToggle !== undefined || rowActions !== undefined;
  const isHovered = hovered && onPress !== undefined;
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
      touch && onPress !== undefined && styles.rowTouch,
      index === 0 && styles.rowFirst,
      isHovered && styles.rowHovered,
      selected && styles.rowSelected,
      active && styles.rowActive,
      !isSplit && focusRing,
    ],
  );
  const cells = columns.map((column) => (
    <View
      key={column.key}
      role="cell"
      style={slot("cell", [styles.cell, layoutOf(column)])}
    >
      <Cell column={column} columns={columns} row={row} slot={slot} />
    </View>
  ));
  const pressableCells = (
    <InsidePressableContext.Provider value>
      {cells}
    </InsidePressableContext.Provider>
  );
  if (!isSplit)
    return onPress ? (
      <Pressable
        {...interactionProps}
        {...currentRow(active)}
        role="row"
        onPress={() => onPress(row)}
        style={rowStyle}
      >
        {pressableCells}
      </Pressable>
    ) : (
      <View {...currentRow(active)} role="row" style={rowStyle}>
        {cells}
      </View>
    );
  // Keeps the columns under their headers in a theme with its own gap.
  const { gap } = StyleSheet.flatten(rowStyle) ?? {};
  return (
    <View
      {...currentRow(active)}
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
      {onPress ? (
        <Pressable
          {...interactionProps}
          onPress={() => onPress(row)}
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
    const { space, tableRow } = getDensityScale(density);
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
      cellText: textSize(typography.control),
      cellStrong: { fontWeight: "500" },
    };
  },
);
