import CircleAlert from "lucide-react-native/icons/circle-alert";
import Search from "lucide-react-native/icons/search";
import SearchX from "lucide-react-native/icons/search-x";
import { useContext, type ReactNode } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import type { TableDisplay } from "../hooks/useTableDisplay";
import { PullToRefreshContext } from "../platform/PullToRefresh";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, webStyle } from "../platform/web";
import {
  useRecordTable,
  type UseRecordTableOptions,
} from "../hooks/useRecordTable";
import { useRowSelection } from "../hooks/useRowSelection";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { EmptyState } from "./EmptyState";
import { FilterPills } from "./FilterPills";
import { Input } from "./Input";
import { usePublishControls, type ListControls } from "./listControls";
import { RecordCard } from "./recordCard";
import { alignmentOf, type RecordColumn } from "./recordColumn";
import type { RecordFilter } from "./recordQuery";
import { HeaderCell, TableRow, useRowMetrics } from "./recordRow";
import { SortButton } from "./recordSort";
import { BulkBar, SelectBox, type RecordBulkAction } from "./recordTableParts";
import { ResponsiveGrid } from "./ResponsiveGrid";
import { useScrollFade } from "./ScrollRow";
import { getTableLayout } from "./tableLayout";
import { RefreshButton, TableTools } from "./tableTools";
import { Text } from "./Text";

export type { RecordColumn } from "./recordColumn";

export type RecordTableProps<Row> = SlotProps<"RecordTable"> &
  Pick<
    UseRecordTableOptions<Row>,
    | "mode"
    | "search"
    | "onSearchChange"
    | "sort"
    | "initialSort"
    | "onSortChange"
    | "filterValues"
    | "onFiltersChange"
    | "isFiltered"
    | "onResetFilters"
    | "totalCount"
    | "hasMore"
    | "loadingMore"
    | "onLoadMore"
  > & {
    "aria-label": string;
    rows: readonly Row[];
    columns: readonly RecordColumn<Row>[];
    getRowId: (row: Row) => string;
    /** Names the row for screen readers, for example "Open PR-2048". */
    getRowLabel?: (row: Row) => string;
    onRowPress?: (row: Row) => void;
    /** Marks the row whose record is open beside the list or over it. */
    activeRowId?: string | null;
    /** Buttons for one row, such as an `ActionMenu`. They never open the row. */
    rowActions?: (row: Row) => ReactNode;
    /** Width of the `rowActions` column. Defaults to 44. */
    rowActionsWidth?: number;
    searchable?: boolean;
    searchPlaceholder?: string;
    filters?: readonly RecordFilter<Row>[];
    /**
     * Pass `useFilterBar()` to share it with a `FilterBar`. Hides the table's own
     * search. The bar then also shows this table's sort, columns and refresh.
     */
    filterState?: UseRecordTableOptions<Row>["filterState"];
    /** Shows this many rows at first, with a "Load more" button for the rest. */
    pageSize?: number;
    /** Shown when there are no rows at all. */
    emptyState?: ReactNode;
    /** The first rows are on their way. */
    loading?: boolean;
    /** Newer rows are on their way. The current ones stay. */
    refreshing?: boolean;
    /**
     * Loads the list again. Adds a refresh button to the toolbar. For pull to
     * refresh on phones, give the `KeyboardSafeView` around it the same function.
     */
    onRefresh?: () => void;
    /**
     * Column choices and the table or cards view, from `useTableDisplay`. Adds
     * their buttons to the toolbar, and to the phone filter sheet.
     */
    display?: TableDisplay;
    /** Loaded rows stay under a message. Without rows it fills the table. */
    error?: string | Error | null;
    onRetry?: () => void;
    /** Adds a box to each row, and one that ticks every visible row. */
    selectable?: boolean;
    /** Controls the ticked rows. Leave it out to let the table own them. */
    selectedIds?: readonly string[];
    onSelectedIdsChange?: (ids: string[]) => void;
    /** Buttons that show while rows are ticked. */
    bulkActions?: readonly RecordBulkAction[];
  };

/**
 * Records in rows, or in cards on a phone. By default it searches, sorts and
 * pages `rows` itself. With `mode="server"` it shows `rows` as they are, and your
 * server does that work.
 */
export const RecordTable = <Row,>({
  "aria-label": ariaLabel,
  rows,
  columns: allColumns,
  mode = "client",
  getRowId,
  getRowLabel,
  onRowPress,
  activeRowId = null,
  rowActions,
  rowActionsWidth = 44,
  filterState,
  searchable = filterState === undefined,
  searchPlaceholder = "Search",
  filters = [],
  emptyState,
  loading = false,
  refreshing = false,
  loadingMore = false,
  error,
  onRetry,
  onRefresh,
  display,
  selectable = false,
  selectedIds,
  onSelectedIdsChange,
  bulkActions = [],
  styles: slotStyles,
  style,
  ...query
}: RecordTableProps<Row>) => {
  const styles = useStyles();
  const slot = useSlots("RecordTable", slotStyles);
  const { spacing } = useTheme();
  const { isWide, touch } = useResponsive();
  const canPull = useContext(PullToRefreshContext);
  const isServer = mode === "server";
  const view = display?.view ?? (isWide ? "table" : "cards");
  const columns = allColumns.filter(
    ({ key }) => !display?.hiddenColumns.includes(key),
  );
  const table = useRecordTable({
    ...query,
    mode,
    rows,
    columns: allColumns,
    filters,
    filterState,
    loadingMore,
  });
  const { filteredCount, nextPageSize, sort, visibleRows } = table;
  const selection = useRowSelection({
    visibleIds: visibleRows.map(getRowId),
    // A deleted row must not stay ticked. A server may just not have sent it yet.
    knownIds: isServer ? undefined : rows.map(getRowId),
    selectedIds,
    onSelectedIdsChange,
  });
  const message = error ? describeProblem(error) : null;

  const sortable = columns.filter((column) => column.sortable !== false);
  const controls: ListControls = {
    sort:
      sortable.length === 0
        ? null
        : {
            options: sortable.map(({ key, header }) => ({
              key,
              label: header,
            })),
            value: sort,
            onChange: table.setSort,
          },
    display: display ? { ...display, shownView: view } : null,
    refresh:
      onRefresh && !canPull
        ? { onRefresh, refreshing: refreshing && !loadingMore }
        : null,
  };
  usePublishControls(filterState?.controls, controls);

  if (!isServer && rows.length === 0 && !loading && message === null)
    return (
      <View style={slot("root", styles.root, style)}>
        <View style={slot("surface", styles.surface)}>
          {emptyState ?? <EmptyState title="Nothing here yet" />}
        </View>
      </View>
    );

  const shared = { columns, slot, onPress: onRowPress, rowActions } as const;
  const propsOf = (row: Row, index: number) => {
    const id = getRowId(row);
    return {
      ...shared,
      row,
      index,
      label: getRowLabel?.(row),
      active: activeRowId !== null && id === activeRowId,
      selected: selectable && selection.isSelected(id),
      onToggle: selectable ? () => selection.toggle(id) : undefined,
    };
  };
  const selectAll = selectable && (
    <SelectBox
      checked={selection.allState}
      label={
        selection.allState === true ? "Unselect all rows" : "Select all rows"
      }
      slot={slot}
      inCard={view === "cards"}
      onToggle={selection.toggleAll}
      testID="select-all"
    />
  );

  const emptyContent = () => {
    if (loading || refreshing) return <Loading slot={slot} />;
    if (message !== null)
      return (
        <EmptyState
          icon={CircleAlert}
          title="The records did not load"
          description={message}
          action={
            onRetry && (
              <Button
                variant="outline"
                size="sm"
                onPress={onRetry}
                testID="record-retry"
              >
                Try again
              </Button>
            )
          }
        />
      );
    if (isServer && !table.isFiltered)
      return emptyState ?? <EmptyState title="Nothing here yet" />;
    return (
      <EmptyState
        icon={SearchX}
        title="No matching records"
        description="Try a different search, or clear the filters."
        action={
          <Button variant="outline" size="sm" onPress={table.resetFilters}>
            Clear search and filters
          </Button>
        }
      />
    );
  };

  const summary = (
    <View style={styles.summary}>
      <Text
        variant="caption"
        tone="muted"
        tabular
        numberOfLines={1}
        role="status"
        testID="record-summary"
        style={slot("summary")}
      >
        {isServer
          ? describeLoaded(visibleRows.length, query.totalCount)
          : describeMatches(filteredCount, table.totalCount)}
      </Text>
      {refreshing && visibleRows.length > 0 && (
        <Text
          variant="caption"
          tone="subtle"
          style={slot("summary")}
          testID="record-refreshing"
        >
          Updating
        </Text>
      )}
    </View>
  );
  // A `FilterBar` has its own way to clear, so a second one would only confuse.
  const clear = !filterState && table.isFiltered && filteredCount > 0 && (
    <Button variant="ghost" size="sm" onPress={table.resetFilters}>
      Clear
    </Button>
  );
  const loadMore = (
    isServer ? table.hasMore && visibleRows.length > 0 : nextPageSize > 0
  ) ? (
    <Button
      variant="outline"
      size="sm"
      onPress={table.loadMore}
      loading={loadingMore}
      disabled={refreshing}
      style={slot("loadMore")}
      testID="record-load-more"
    >
      {isServer ? "Load more" : `Load ${nextPageSize} more`}
    </Button>
  ) : null;

  const tools = !filterState && (display || controls.refresh) && (
    <TableTools
      display={controls.display}
      refresh={controls.refresh}
      narrow={!isWide}
    />
  );
  const search = searchable && (
    <View style={isWide ? styles.searchWide : styles.searchNarrow}>
      <Input
        size="toolbar"
        aria-label={searchPlaceholder}
        placeholder={searchPlaceholder}
        value={table.search}
        onChangeText={table.setSearch}
        leftIcon={Search}
        clearable
        autoCorrect={false}
        autoCapitalize="none"
        testID="record-search"
      />
    </View>
  );
  const pills = filters.map((filter) => (
    <FilterPills
      key={filter.key}
      aria-label={`Filter by ${filter.label.toLowerCase()}`}
      // Counts of the loaded rows would look like counts of them all.
      options={isServer ? filter.options : table.getFilterOptions(filter)}
      value={table.selection[filter.key] ?? null}
      onValueChange={(value) => table.setFilter(filter.key, value)}
    />
  ));

  // Keeps "Select all" above the boxes in a theme with its own card shape.
  const card = StyleSheet.flatten(slot("card", styles.card)) ?? {};
  const inset =
    Number(card.paddingHorizontal ?? card.padding ?? 0) +
    Number(card.borderLeftWidth ?? card.borderWidth ?? 0);
  const cards = visibleRows.map((row, index) => (
    <RecordCard key={getRowId(row)} {...propsOf(row, index)} />
  ));

  return (
    <View style={slot("root", styles.root, style)}>
      {(search || filters.length > 0 || tools) && (
        <View
          style={slot(
            "toolbar",
            isWide ? styles.toolbarWide : styles.toolbarNarrow,
          )}
        >
          {isWide ? (
            <>
              {search}
              {pills}
              {tools && <View style={styles.tools}>{tools}</View>}
            </>
          ) : (
            <>
              {(search || tools) && (
                <View style={styles.toolbarLine}>
                  {search}
                  {tools}
                </View>
              )}
              {pills}
            </>
          )}
        </View>
      )}

      <Collapsible
        open={message !== null && visibleRows.length > 0}
        gap={spacing.md}
        unmountOnCollapse
      >
        {message !== null && visibleRows.length > 0 && (
          <Banner
            tone="danger"
            title="The list could not be updated"
            action={
              onRetry && (
                <Button
                  variant="outline"
                  size="sm"
                  onPress={onRetry}
                  loading={refreshing || loadingMore}
                  testID="record-retry"
                >
                  Try again
                </Button>
              )
            }
            style={slot("errorBanner")}
          >
            {`${message} You still see the records from before.`}
          </Banner>
        )}
      </Collapsible>

      {view === "table" ? (
        <View
          aria-busy={loading || refreshing}
          style={slot("surface", styles.surface)}
        >
          <TableGrid
            label={ariaLabel}
            columns={columns}
            rows={visibleRows}
            slot={slot}
            extras={[
              ...(selectable ? [touch ? 32 : 28] : []),
              ...(rowActions ? [rowActionsWidth] : []),
            ]}
          >
            {(layoutOf) => (
              <>
                <View role="row" style={slot("headerRow", styles.headerRow)}>
                  {selectAll && (
                    <View role="columnheader" style={styles.selectCell}>
                      {selectAll}
                    </View>
                  )}
                  {columns.map((column) => (
                    <HeaderCell
                      key={column.key}
                      column={column}
                      cell={layoutOf(column)}
                      sort={sort}
                      slot={slot}
                      onSort={() => table.toggleSort(column.key)}
                    />
                  ))}
                  {rowActions && (
                    <View
                      role="columnheader"
                      aria-label="Actions"
                      style={{ width: rowActionsWidth }}
                    />
                  )}
                </View>
                {visibleRows.map((row, index) => (
                  <TableRow
                    key={getRowId(row)}
                    {...propsOf(row, index)}
                    rowActionsWidth={rowActionsWidth}
                    layoutOf={layoutOf}
                  />
                ))}
              </>
            )}
          </TableGrid>
          {visibleRows.length === 0 && emptyContent()}
          <TableFooter slot={slot}>
            {summary}
            {clear}
            {loadMore}
          </TableFooter>
        </View>
      ) : (
        <View aria-busy={loading || refreshing} style={styles.cards}>
          <View
            style={[
              styles.cardsHeader,
              touch && styles.cardsHeaderTouch,
              selectable && visibleRows.length > 0 && { paddingLeft: inset },
            ]}
          >
            {visibleRows.length > 0 && selectAll && (
              <View style={styles.cardsSelect}>{selectAll}</View>
            )}
            {summary}
            {controls.sort && visibleRows.length > 0 && (
              <>
                <Text variant="caption" tone="subtle" aria-hidden>
                  ·
                </Text>
                <SortButton
                  sort={controls.sort}
                  slot={slot}
                  openTray={() => filterState?.controls?.openTray() ?? false}
                />
              </>
            )}
            <View style={styles.cardsHeaderEnd}>
              {clear}
              {!isWide && filterState && controls.refresh && (
                <RefreshButton refresh={controls.refresh} quiet />
              )}
            </View>
          </View>
          <View role="list" aria-label={ariaLabel} testID="record-cards">
            {isWide ? (
              <ResponsiveGrid
                measure="container"
                gap="sm"
                columns={{ sm: 1, md: 2, lg: 3 }}
              >
                {cards}
              </ResponsiveGrid>
            ) : (
              <View style={styles.cardList}>{cards}</View>
            )}
          </View>
          {visibleRows.length === 0 && (
            <View style={slot("surface", styles.surface)}>
              {emptyContent()}
            </View>
          )}
          {loadMore && (
            <View style={slot("footer", styles.cardsFooter)}>{loadMore}</View>
          )}
        </View>
      )}

      {selectable && (
        <BulkBar
          visible={selection.selectedIds.length > 0}
          selection={selection}
          actions={bulkActions}
          slot={slot}
        />
      )}
    </View>
  );
};

/**
 * The table itself. Columns share its width, and it scrolls sideways when they
 * would get too narrow to read.
 */
const TableGrid = <Row,>({
  label,
  columns,
  rows,
  slot,
  extras,
  children,
}: {
  label: string;
  columns: readonly RecordColumn<Row>[];
  rows: readonly Row[];
  slot: SlotResolver<"RecordTable">;
  /** Widths of the select box and the row's actions. */
  extras: readonly number[];
  children: (layoutOf: (column: RecordColumn<Row>) => ViewStyle) => ReactNode;
}) => {
  const styles = useStyles();
  const { width, fadeStyle, scrollProps } = useScrollFade();
  const { minWidth, columns: cells } = getTableLayout({
    columns,
    rows,
    extras,
    ...useRowMetrics(slot),
  });
  const layoutOf = (column: RecordColumn<Row>): ViewStyle => {
    const { floor = 0, flex = null } = cells.get(column.key) ?? {};
    return {
      alignItems: alignmentOf(column) === "right" ? "flex-end" : "flex-start",
      ...(flex === null
        ? { flexShrink: 0, width: floor }
        : { flex, minWidth: floor }),
    };
  };
  const fits = width !== null && width >= minWidth;
  return (
    <ScrollView
      {...scrollProps}
      scrollEnabled={!fits}
      style={[
        styles.scroll,
        fadeStyle,
        // A box that can scroll would keep the header from sticking to the page.
        fits && webStyle({ overflowX: "visible", overflowY: "visible" }),
      ]}
      contentContainerStyle={
        isWeb || width === null
          ? { minWidth, width: "100%" }
          : { width: Math.max(minWidth, width) }
      }
      testID="record-scroll"
    >
      <View
        role="table"
        aria-label={label}
        style={styles.table}
        testID="record-table"
      >
        {children(layoutOf)}
      </View>
    </ScrollView>
  );
};

/** The count and "Load more", under the rows and inside the same frame. */
const TableFooter = ({
  slot,
  children,
}: {
  slot: SlotResolver<"RecordTable">;
  children: ReactNode;
}) => {
  const styles = useStyles();
  const { padding } = useRowMetrics(slot);
  return (
    <View
      style={slot("footer", [
        styles.footer,
        { paddingHorizontal: padding / 2 },
      ])}
    >
      {children}
    </View>
  );
};

const describeProblem = (error: string | Error): string => {
  const text = (typeof error === "string" ? error : error.message).trim();
  if (text === "") return "Something went wrong.";
  return /[.!?]$/.test(text) ? text : `${text}.`;
};

const countRecords = (count: number) =>
  `${count} ${count === 1 ? "record" : "records"}`;

const describeMatches = (matching: number, total: number) =>
  matching === total ? countRecords(total) : `${matching} of ${total} records`;

const describeLoaded = (loaded: number, total: number | undefined) =>
  total === undefined
    ? `${countRecords(loaded)} loaded`
    : describeMatches(loaded, Math.max(loaded, total));

const Loading = ({ slot }: { slot: SlotResolver<"RecordTable"> }) => {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View
      role="status"
      style={slot("loading", styles.loading)}
      testID="record-loading"
    >
      <ActivityIndicator size={18} color={colors.textSubtle} />
      <Text variant="label" tone="muted">
        Loading records
      </Text>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => {
    const { space, tableHeader } = getDensityScale(density);
    // The frame's inside corners, so a fill never covers its border.
    const corner = Math.max(0, radii.lg - borders.width);
    return {
      root: { alignSelf: "stretch", gap: spacing.md },
      toolbarWide: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.md,
      },
      toolbarNarrow: { gap: spacing.md },
      toolbarLine: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.sm,
      },
      tools: { marginLeft: "auto" },
      searchWide: { flexBasis: 200, flexGrow: 1, maxWidth: 360, minWidth: 200 },
      searchNarrow: { flex: 1, minWidth: 0 },
      surface: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderRadius: radii.lg,
        borderWidth: borders.width,
      },
      scroll: { flexGrow: 0 },
      table: { flex: 1, minWidth: 0 },
      headerRow: {
        backgroundColor: colors.surfaceSubtle,
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
        borderTopLeftRadius: corner,
        borderTopRightRadius: corner,
        flexDirection: "row",
        gap: spacing.lg,
        height: tableHeader,
        paddingHorizontal: space(spacing.lg),
        ...webStyle({ position: "sticky", top: 0, zIndex: 1 }),
      },
      selectCell: { alignSelf: "stretch", justifyContent: "center" },
      card: { borderWidth: borders.width, padding: space(spacing.md) },
      cards: { gap: spacing.sm },
      cardList: { gap: spacing.sm },
      cardsHeader: {
        alignItems: "center",
        flexDirection: "row",
        gap: 6,
        minHeight: 32,
      },
      // Press areas reach into the gaps, so the line itself stays slim.
      cardsHeaderTouch: { marginVertical: -6, minHeight: 44 },
      // The words then start where the words of each card do.
      cardsSelect: { marginRight: -6 },
      cardsHeaderEnd: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.sm,
        marginLeft: "auto",
      },
      cardsFooter: { alignItems: "center", paddingTop: spacing.xs },
      loading: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.md,
        justifyContent: "center",
        minHeight: 160,
      },
      summary: { flexDirection: "row", flexShrink: 0, gap: spacing.md },
      footer: {
        alignItems: "center",
        backgroundColor: colors.surfaceSubtle,
        borderBottomLeftRadius: corner,
        borderBottomRightRadius: corner,
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        flexDirection: "row",
        gap: spacing.md,
        justifyContent: "space-between",
        minHeight: tableHeader + spacing.xs,
        paddingVertical: spacing.xs,
      },
    };
  },
);
