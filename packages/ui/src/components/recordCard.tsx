import { Children, Fragment, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { InsidePressableContext } from "../platform/InsidePressable";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import type { SlotResolver } from "../theme/slots";
import { noOutline } from "../platform/web";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { textSize } from "../tokens/scales";
import {
  cellText,
  emptyCell,
  getTitleColumn,
  isTabular,
  type RecordColumn,
} from "./recordColumn";
import {
  currentRow,
  getRowFocus,
  getOpener,
  isWords,
  TotalText,
  type RowProps,
} from "./recordRow";
import { SelectBox } from "./recordTableParts";
import { Text } from "./Text";
import { rowFocusMark } from "./useRowNavigation";

type Slot = SlotResolver<"RecordTable">;

/** Custom content of a card, or undefined to show the plain value. */
const drawCustom = <Row,>(column: RecordColumn<Row>, row: Row) =>
  (column.renderMobile ?? column.render)?.(row);

/** True when there is nothing to see, so no label or dot is left on its own. */
const isBlank = (node: ReactNode) =>
  node === "" || Children.toArray(node).length === 0;

const cardIndentStep = 16;
/** Deeper cards stop here, so a phone keeps room for their words. */
const maxCardDepth = 4;

type Fact = {
  key: string;
  label: string;
  node: ReactNode;
  tabular: boolean;
};

const getFacts = <Row,>(
  columns: readonly RecordColumn<Row>[],
  row: Row,
  labelOf: (column: RecordColumn<Row>) => string,
): Fact[] =>
  columns.flatMap((column) => {
    const custom = drawCustom(column, row);
    const text = cellText(column, row);
    const node =
      custom === undefined ? (text === emptyCell ? "" : text) : custom;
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
const Facts = ({ facts, slot }: { facts: readonly Fact[]; slot: Slot }) => {
  const styles = useStyles();
  return (
    <View style={styles.facts}>
      {facts.map(({ key, label, node, tabular }, index) => (
        <Fragment key={key}>
          {index > 0 && (
            <Text variant="label" tone="subtle" aria-hidden style={styles.dot}>
              ·
            </Text>
          )}
          {isWords(node) ? (
            <Text
              variant="label"
              tone="muted"
              tabular={tabular}
              numberOfLines={1}
              style={slot("cardText", styles.fact)}
            >
              {`${label} ${node}`.trim()}
            </Text>
          ) : (
            <View style={styles.customFact}>
              {label !== "" && (
                <Text
                  variant="label"
                  tone="muted"
                  style={slot("cardText", styles.fact)}
                >
                  {label}
                </Text>
              )}
              {node}
            </View>
          )}
        </Fragment>
      ))}
    </View>
  );
};

/**
 * One record on a card: its title and status, then what it is about, then its
 * number, date and amount.
 */
export const RecordCard = <Row,>({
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
  rowActionsPlacement,
  navigation,
}: RowProps<Row> & { rowActionsPlacement: "corner" | "inline" }) => {
  const styles = useStyles();
  const { pressed, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const isSplit = onToggle !== undefined || rowActions !== undefined;
  const title = getTitleColumn(columns);
  const columnsAt = (name: RecordColumn<Row>["mobile"]) =>
    columns.filter(
      (column) => column !== title && (column.mobile ?? "meta") === name,
    );
  const [status] = columnsAt("status");
  const statusText = status ? cellText(status, row).toLowerCase() : null;
  const customStatus = status && drawCustom(status, row);
  const customTitle = title && drawCustom(title, row);
  const subtitles = getFacts(
    columnsAt("subtitle"),
    row,
    ({ mobileLabel = "" }) => mobileLabel,
  );
  const metas = getFacts(
    columnsAt("meta"),
    row,
    // A "Scheduled" badge already says what "Scheduled Mar 18" would repeat.
    ({ mobileLabel, header }) => {
      const words = mobileLabel ?? header;
      return words.toLowerCase() === statusText ? "" : words;
    },
  );
  const values = getFacts(
    columnsAt("value"),
    row,
    ({ mobileLabel = "" }) => mobileLabel,
  );

  const open = getOpener({ row, href, onPress });
  const content = (
    <InsidePressableContext.Provider value={open !== undefined}>
      <View style={styles.top}>
        <View style={styles.title}>
          {title &&
            (customTitle === undefined || isWords(customTitle) ? (
              <Text
                numberOfLines={1}
                style={slot("cardTitle", styles.titleText)}
              >
                {customTitle ?? cellText(title, row)}
              </Text>
            ) : (
              customTitle
            ))}
        </View>
        {status && (
          <View style={styles.status}>
            {customStatus === undefined || isWords(customStatus) ? (
              <Text variant="label" tone="muted">
                {customStatus ?? cellText(status, row)}
              </Text>
            ) : (
              customStatus
            )}
          </View>
        )}
      </View>
      {subtitles.length > 0 && <Facts facts={subtitles} slot={slot} />}
      {(metas.length > 0 || values.length > 0) && (
        <View style={styles.bottom}>
          <Facts facts={metas} slot={slot} />
          {values.map(({ key, label: words, node }) =>
            isWords(node) ? (
              <Text
                key={key}
                variant="label"
                tabular
                style={slot("cardValue", styles.value)}
              >
                {`${words} ${node}`.trim()}
              </Text>
            ) : (
              <View key={key} style={styles.status}>
                {node}
              </View>
            ),
          )}
        </View>
      )}
    </InsidePressableContext.Provider>
  );
  const cardFocus = !open && getRowFocus(navigation, interactionProps);
  const cardStyle = slot(
    [
      "card",
      index % 2 === 1 && !active && !selected && "cardAlternate",
      pressed && "cardPressed",
      selected && "cardSelected",
      active && "cardActive",
    ],
    [
      styles.card,
      isSplit && styles.cardSplit,
      pressed && styles.pressed,
      selected && styles.selected,
      active && styles.active,
      (!isSplit || cardFocus) && focusRing,
    ],
  );
  const opener = open && {
    ...interactionProps,
    ...(navigation.hasKeys && rowFocusMark),
    role: "button" as const,
    "aria-label": label,
    ...open,
  };
  return (
    <View
      {...currentRow(active)}
      {...cardFocus}
      ref={navigation.frameRef}
      role="listitem"
      style={[
        depth > 0 && {
          marginLeft: Math.min(depth, maxCardDepth) * cardIndentStep,
        },
        // The card inside draws the ring.
        cardFocus && noOutline,
      ]}
      testID="record-card"
    >
      {!isSplit ? (
        opener ? (
          <Pressable {...opener} style={cardStyle}>
            {content}
          </Pressable>
        ) : (
          <View style={cardStyle}>{content}</View>
        )
      ) : (
        <View style={cardStyle}>
          {onToggle && (
            <View style={styles.select}>
              <SelectBox
                checked={selected}
                label={`Select ${label ?? `record ${index + 1}`}`}
                slot={slot}
                inCard
                onToggle={onToggle}
                testID="select-row"
              />
            </View>
          )}
          {opener ? (
            <Pressable
              {...opener}
              style={[styles.press, focusRing]}
              testID="record-open"
            >
              {content}
            </Pressable>
          ) : (
            <View style={styles.press}>{content}</View>
          )}
          {rowActions && (
            <View
              style={slot(
                "rowActions",
                rowActionsPlacement === "inline"
                  ? styles.actionsInline
                  : styles.actions,
              )}
            >
              {rowActions(row)}
            </View>
          )}
        </View>
      )}
    </View>
  );
};

/** The totals on a card of their own, each with its column's name. */
export const SummaryCard = <Row,>({
  columns,
  values,
  slot,
}: {
  columns: readonly RecordColumn<Row>[];
  values: Readonly<Record<string, ReactNode>>;
  slot: Slot;
}) => {
  const styles = useStyles();
  const title = getTitleColumn(columns);
  const heading = title && values[title.key];
  const lines = columns.filter(
    (column) => column !== title && !isBlank(values[column.key]),
  );
  return (
    <View
      role="group"
      aria-label={isWords(heading) ? String(heading) : "Totals"}
      style={slot(["card", "summaryRow"], [styles.card, styles.summary])}
      testID="record-totals"
    >
      {!isBlank(heading) && <TotalText slot={slot}>{heading}</TotalText>}
      {lines.map((column) => (
        <View key={column.key} style={styles.bottom}>
          <Text
            variant="label"
            tone="muted"
            style={slot("cardText", styles.fact)}
          >
            {column.mobileLabel || column.header}
          </Text>
          <TotalText slot={slot}>{values[column.key]}</TotalText>
        </View>
      ))}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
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
  },
);
