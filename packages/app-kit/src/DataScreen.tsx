import {
  createThemedStyles,
  Drawer,
  FilterBar,
  KeyboardSafeView,
  Presence,
  RecordTable,
  resolveSlotStyles,
  ScreenHeader,
  useControllableState,
  useFilterBar,
  useOwnWidth,
  useResponsive,
  useTableDisplay,
  useTheme,
  type FilterBarProps,
  type FilterFacet,
  type RecordColumn,
  type RecordTableProps,
  type ScreenHeaderProps,
  type SlotStyles,
  type UseTableDisplayOptions,
} from "@phouse/ui";
import { useRef, useState, type ReactNode } from "react";
import { Platform, View, type StyleProp, type ViewStyle } from "react-native";
import type {
  ServerRecordTable,
  ServerTableProps,
} from "./useServerRecordTable";

export type DataScreenSlots = {
  root: ViewStyle;
  /** Around the header, the filters and the table. */
  content: ViewStyle;
  /** The open record beside the list. Phones use a `Drawer` instead. */
  detail: ViewStyle;
};

export type DataScreenDetailContext = {
  close: () => void;
  /** `pane` sits beside the list. `overlay` covers it. */
  presentation: "pane" | "overlay";
};

export type DataScreenProps<Row> = {
  /** The result of `useServerRecordTable`. */
  list: ServerRecordTable<Row>;
  header: ScreenHeaderProps;
  columns: readonly RecordColumn<Row>[];
  /** Fewer columns for the narrower list beside an open record. */
  columnsBesideDetail?: readonly RecordColumn<Row>[];
  /**
   * Filters above the table. A `dateRange` facet adds a range of days, and
   * `useAsyncFilterFacet` makes one that your server searches.
   */
  facets?: readonly FilterFacet<Row>[];
  searchPlaceholder?: string;
  /** Names a row for screen readers, for example "Open PR-2048". */
  getRowLabel?: (row: Row) => string;
  /**
   * Draws the open record, often as a `RecordDetailView` with
   * `onClose={close}`. Without it, use `tableProps.onRowPress` to go elsewhere.
   */
  renderDetail?: (row: Row, context: DataScreenDetailContext) => ReactNode;
  /** Names the open record's panel. Defaults to "Details". */
  getDetailTitle?: (row: Row) => string;
  /** Controls the open record, for example from the URL. */
  activeRowId?: string | null;
  initialActiveRowId?: string | null;
  onActiveRowIdChange?: (id: string | null) => void;
  /**
   * The open record when the list may not have loaded it, such as one from a
   * link. The list's own row wins.
   */
  activeRow?: Row | null;
  /** Width of the panel beside the list. Defaults to 420. */
  detailWidth?: number;
  /**
   * Column choices and the table or cards view, which people change in the toolbar
   * or the phone filter sheet. `storageKey` names the saved choices, and `storage`
   * is where they go. Leave it out for a fixed table.
   */
  display?: Omit<UseTableDisplayOptions<Row>, "columns">;
  /**
   * Adds pull to refresh on phones and a refresh button elsewhere. Defaults to
   * true.
   */
  refreshable?: boolean;
  /** Anything between the filters and the table, such as a `Banner`. */
  children?: ReactNode;
  /** More props for the table, such as `selectable` and `bulkActions`. */
  tableProps?: Partial<
    Omit<
      RecordTableProps<Row>,
      | keyof ServerTableProps<Row>
      | "columns"
      | "activeRowId"
      | "filterState"
      | "display"
    >
  >;
  /** More props for the filters, such as `styles`. */
  filterBarProps?: Pick<
    FilterBarProps<Row>,
    | "searchable"
    | "searchDebounceMs"
    | "presentation"
    | "activeFilters"
    | "chipLayout"
    | "trayLabel"
    | "styles"
    | "style"
  >;
  styles?: SlotStyles<DataScreenSlots>;
  style?: StyleProp<ViewStyle>;
};

/** From this width, an open record fits beside the list. */
const paneMinWidth = 880;

/**
 * A whole screen for one list: header, filters, table and the open record. It
 * fills its parent and scrolls by itself, so do not put it in a scroll view.
 */
export const DataScreen = <Row,>({
  list,
  header,
  columns,
  columnsBesideDetail = columns,
  facets = [],
  searchPlaceholder,
  getRowLabel,
  renderDetail,
  getDetailTitle = () => "Details",
  activeRowId: controlledId,
  initialActiveRowId = null,
  onActiveRowIdChange,
  activeRow,
  detailWidth = 420,
  display: displayOptions,
  refreshable = true,
  children,
  tableProps,
  filterBarProps,
  styles: slotStyles,
  style,
}: DataScreenProps<Row>) => {
  const styles = useStyles();
  const { motion } = useTheme();
  const { isWide } = useResponsive();
  const { width, onLayout } = useOwnWidth();
  const [activeId, setActiveId] = useControllableState<string | null>(
    controlledId,
    initialActiveRowId,
    onActiveRowIdChange,
  );
  const filters = useFilterBar<Row>({
    facets,
    search: list.search,
    onSearchChange: list.setSearch,
    selection: list.filters,
    onSelectionChange: list.setFilters,
  });

  const display = useTableDisplay({ columns, ...displayOptions });

  const { getRowId } = list.tableProps;
  const find = (rows: readonly Row[]) =>
    rows.find((row) => getRowId(row) === activeId);
  // An open record stays open when a new search drops it from the list. The
  // overlay also needs it after closing, while it slides away.
  const [last, setLast] = useState<Row | null>(null);
  const found = find(list.rows) ?? (activeRow ? find([activeRow]) : undefined);
  if (found !== undefined && found !== last) setLast(found);
  const shown = found ?? last;
  const isOpen =
    activeId !== null && shown !== null && getRowId(shown) === activeId;

  const beside = width >= paneMinWidth;
  // The panel is not a dialog, so nothing else gives the focus back to its row.
  const opener = useRef<HTMLElement | null>(null);
  // A record that is open from the start, as from a link, is in place already.
  const [wasOpened, setOpened] = useState(false);
  const open = (row: Row) => {
    setOpened(true);
    // Phones have neither global, and naming a missing one throws.
    const focused =
      Platform.OS === "web" &&
      typeof document !== "undefined" &&
      typeof HTMLElement !== "undefined"
        ? document.activeElement
        : null;
    opener.current =
      focused !== null && focused instanceof HTMLElement ? focused : null;
    setActiveId(getRowId(row));
  };
  const close = () => {
    setActiveId(null);
    if (beside) opener.current?.focus();
  };
  const draw = (
    row: Row,
    presentation: DataScreenDetailContext["presentation"],
  ) => (
    // A new record starts at its first tab, at the top.
    <View key={getRowId(row)} style={styles.fill}>
      {renderDetail?.(row, { close, presentation })}
    </View>
  );

  return (
    <View
      style={resolveSlotStyles("root", {
        base: styles.root,
        styles: slotStyles,
        style,
      })}
      onLayout={onLayout}
      testID="data-screen"
    >
      <KeyboardSafeView
        onRefresh={refreshable ? list.refetch : undefined}
        styles={{
          content: resolveSlotStyles("content", {
            base: [styles.content, isWide && styles.contentWide],
            styles: slotStyles,
          }),
        }}
      >
        <ScreenHeader count={list.totalCount} {...header} />
        <FilterBar
          searchPlaceholder={searchPlaceholder}
          {...filterBarProps}
          filters={filters}
          resultCount={list.totalCount}
        />
        {children}
        <RecordTable
          aria-label={header.title}
          getRowLabel={getRowLabel}
          onRowPress={renderDetail && open}
          {...tableProps}
          {...list.tableProps}
          columns={isOpen && beside ? columnsBesideDetail : columns}
          activeRowId={activeId}
          filterState={filters}
          display={displayOptions && display}
          onRefresh={refreshable ? list.tableProps.onRefresh : undefined}
        />
      </KeyboardSafeView>
      {renderDetail && shown !== null && beside && (
        <Presence
          visible={isOpen}
          animateOnMount={wasOpened}
          from={{ opacity: 0, translateX: motion.distance.slide * 3 }}
          role="complementary"
          aria-label={getDetailTitle(shown)}
          style={resolveSlotStyles("detail", {
            base: [
              styles.detail,
              { width: detailWidth },
              !isOpen && styles.detailLeaving,
            ],
            styles: slotStyles,
          })}
          testID="data-screen-detail"
        >
          {draw(shown, "pane")}
        </Presence>
      )}
      {renderDetail && shown !== null && !beside && (
        <Drawer
          visible={isOpen}
          onClose={close}
          title={getDetailTitle(shown)}
          hideHeader
          scrollable={false}
          size="full"
        >
          {draw(shown, "overlay")}
        </Drawer>
      )}
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, spacing }) => ({
  root: { flex: 1, flexDirection: "row", minHeight: 0, overflow: "hidden" },
  fill: { flex: 1, minHeight: 0 },
  content: { gap: spacing.md, padding: spacing.lg, paddingTop: spacing.md },
  contentWide: { gap: spacing.lg, padding: spacing.xl },
  detail: {
    backgroundColor: colors.surface,
    borderLeftColor: colors.border,
    borderLeftWidth: borders.width,
    minHeight: 0,
  },
  // The list has its room back at once, under the panel that slides away.
  detailLeaving: { bottom: 0, position: "absolute", right: 0, top: 0 },
}));
