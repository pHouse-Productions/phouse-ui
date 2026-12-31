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
import { breakpoints } from "../tokens/scales";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { EmptyState } from "./EmptyState";
import { FilterPills } from "./FilterPills";
import { Input } from "./Input";
import { usePublishControls, type ListControls } from "./listControls";
import { RecordCard, SummaryCard } from "./recordCard";
import { alignmentOf, type RecordColumn } from "./recordColumn";
import { resolveNoun, type RecordNoun } from "./recordNoun";
import type { RecordFilter } from "./recordQuery";
import {
  getSelectWidth,
  HeaderCell,
  indentStep,
  isWords,
  SummaryRow,
  TableRow,
  useRowMetrics,
} from "./recordRow";
import { SortButton } from "./recordSort";
import { BulkBar, SelectBox, type RecordBulkAction } from "./recordTableParts";
import { ResponsiveGrid, useOwnWidth } from "./ResponsiveGrid";
import { useScrollFade } from "./ScrollRow";
import { getTableLayout } from "./tableLayout";
import { RefreshButton, TableTools } from "./tableTools";
import { Text } from "./Text";
import { useRowNavigation } from "./useRowNavigation";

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
    | "allowSortReset"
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
    /**
     * Makes each row or card a real link on the web, so people can open it in a new
     * tab. A plain click still runs `onRowPress` when there is one. Phones ignore it,
     * and so does a row without an address.
     */
    getRowHref?: (row: Row) => string | undefined;
    /**
     * How deep a row sits under the ones above it, for grouped records. 0 (default)
     * is the top. It indents the title, or the whole card. Send `rows` in the order
     * of the groups, and turn sorting off on the columns.
     */
    getRowDepth?: (row: Row) => number;
    /**
     * Totals under the rows, by column key. Hidden columns leave theirs out. Cards
     * show them on a last card. The table never adds anything up itself.
     */
    summaryRow?: Readonly<Record<string, ReactNode>>;
    /** Why the next page did not load. The last bar shows it, with "Retry". */
    loadMoreError?: string | Error | null;
    /** Defaults to asking for the next page again. */
    onRetryLoadMore?: () => void;
    /**
     * Replaces the words of the count, for a list whose pages are not records, such as
     * "60 workouts · 30 of 95 days".
     */
    footerLabel?: string;
    /**
     * Your own last bar, inside the table's frame and under the totals. It replaces
     * the count and "Load more", so add what you still need from them.
     */
    footer?: ReactNode;
    /**
     * Leaves out the last bar and the count, and any `footer`. "Load more" goes with
     * them, so use it for a short list that is all here.
     */
    hideFooter?: boolean;
    /**
     * What decides between rows and cards. `viewport` (default) is the window's width.
     * `container` is the table's own, for a table in a side pane. Both change at 768px.
     */
    responsiveBy?: "viewport" | "container";
    /**
     * What the rows are, such as `"job"` or `{ singular: "entry", plural: "entries" }`.
     * The count and the messages use it. Defaults to "record".
     */
    recordNoun?: RecordNoun;
    /** Marks the row whose record is open beside the list or over it. */
    activeRowId?: string | null;
    /**
     * Scrolls to the active row when it changes, as little as needed. Only browsers can.
     */
    keepActiveRowVisible?: boolean;
    /**
     * Turns on the Up and Down keys while a row has the focus. Gets the id of the row
     * they move to, so set `activeRowId` to it. Web only.
     */
    onActiveRowChange?: (key: string) => void;
    /** Buttons for one row, such as an `ActionMenu`. They never open the row. */
    rowActions?: (row: Row) => ReactNode;
    /**
     * Where a card puts `rowActions`. `corner` (default) tucks them into the top corner,
     * past the card's padding. `inline` centers them at the end, inside the padding.
     * Rows look the same with both.
     */
    rowActionsPlacement?: "corner" | "inline";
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
  getRowHref,
  getRowDepth,
  summaryRow,
  loadMoreError,
  onRetryLoadMore,
  footerLabel,
  footer: ownFooter,
  hideFooter = false,
  responsiveBy = "viewport",
  recordNoun,
  activeRowId = null,
  keepActiveRowVisible = false,
  onActiveRowChange,
  rowActions,
  rowActionsPlacement = "corner",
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
  const { isWide: isWindowWide, touch } = useResponsive();
  const own = useOwnWidth();
  const byContainer = responsiveBy === "container";
  const isWide = byContainer ? own.width >= breakpoints.wide : isWindowWide;
  const onLayout = byContainer ? own.onLayout : undefined;
  const noun = resolveNoun(recordNoun);
  const footer = hideFooter ? null : ownFooter;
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
  const { filteredCount, sort, visibleRows } = table;
  const visibleIds = visibleRows.map(getRowId);
  const { listProps, getRowNavigation } = useRowNavigation({
    ids: visibleIds,
    activeId: activeRowId,
    view,
    keepVisible: keepActiveRowVisible,
    onChange: onActiveRowChange,
  });
  const selection = useRowSelection({
    visibleIds,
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
            canReset: query.allowSortReset === true,
          },
    display: display ? { ...display, shownView: view } : null,
    refresh:
      onRefresh && !canPull
        ? { onRefresh, refreshing: refreshing && !loadingMore }
        : null,
    noun: recordNoun ?? null,
  };
  usePublishControls(filterState?.controls, controls);

  const drawFooter = (divided: boolean) => (
    <View
      style={slot("footerContent", [
        styles.footerContent,
        divided && styles.footerDivided,
      ])}
      testID="record-footer"
    >
      {isWords(footer) ? <Text tone="muted">{footer}</Text> : footer}
    </View>
  );

  const hasFooter = footer != null && footer !== false;

  if (!isServer && rows.length === 0 && !loading && message === null)
    return (
      <View style={slot("root", styles.root, style)} onLayout={onLayout}>
        <View style={slot("surface", styles.surface)}>
          {emptyState ?? <EmptyState title="Nothing here yet" />}
          {hasFooter && drawFooter(true)}
        </View>
      </View>
    );

  const shared = { columns, slot, onPress: onRowPress, rowActions } as const;
  const depthOf = (row: Row) => Math.max(0, getRowDepth?.(row) || 0);
  const propsOf = (row: Row, index: number) => {
    const id = getRowId(row);
    return {
      ...shared,
      row,
      index,
      label: getRowLabel?.(row),
      href: isWeb ? getRowHref?.(row) || undefined : undefined,
      depth: depthOf(row),
      active: activeRowId !== null && id === activeRowId,
      selected: selectable && selection.isSelected(id),
      onToggle: selectable ? () => selection.toggle(id) : undefined,
      navigation: getRowNavigation(id),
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
    if (loading || refreshing)
      return <Loading slot={slot} noun={noun.plural} />;
    if (message !== null)
      return (
        <EmptyState
          icon={CircleAlert}
          title={`The ${noun.plural} did not load`}
          description={message}
          action={
            onRetry && (
              <Button
                variant="outline"
                size="sm"
                onPress={() => onRetry()}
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
        title={`No matching ${noun.plural}`}
        description="Try a different search, or clear the filters."
        action={
          <Button variant="outline" size="sm" onPress={table.resetFilters}>
            Clear search and filters
          </Button>
        }
      />
    );
  };

  const hasRows = visibleRows.length > 0;
  // A list that grows has one bar at its end: the count, then the way to more.
  const isPaged = isServer
    ? query.hasMore !== undefined || query.onLoadMore !== undefined
    : query.pageSize !== undefined;
  const count = (
    <Text
      variant="caption"
      tone="muted"
      tabular
      numberOfLines={footerLabel === undefined ? 1 : 2}
      role="status"
      testID="record-summary"
      style={slot("summary", styles.count)}
    >
      {footerLabel ??
        (isServer
          ? describeLoaded(
              visibleRows.length,
              query.totalCount,
              table.hasMore,
              noun,
            )
          : describeMatches(
              visibleRows.length,
              filteredCount,
              table.totalCount,
              noun,
            ))}
    </Text>
  );
  const updating = refreshing && hasRows && (
    <Text
      variant="caption"
      tone="subtle"
      style={slot("summary")}
      testID="record-refreshing"
    >
      Updating
    </Text>
  );
  const countsOnTop = !isPaged && !hasFooter && !hideFooter;
  // The usual last bar has "Clear". Without that bar it moves to the toolbar.
  const clearsOnTop = (hasFooter || hideFooter) && view === "table";
  // A `FilterBar` has its own way to clear, so a second one would only confuse.
  const clear = !filterState && table.isFiltered && filteredCount > 0 && (
    <Button variant="ghost" size="sm" onPress={table.resetFilters}>
      Clear
    </Button>
  );
  // In a wide window the `FilterBar` has the refresh button.
  const cardsRefresh =
    !isWide && !isWindowWide && filterState && controls.refresh;
  // Without anything to say, the line would only leave a gap above the cards.
  const hasCardsHeader =
    countsOnTop ||
    updating ||
    clear ||
    cardsRefresh ||
    (visibleRows.length > 0 && (selectAll || controls.sort));
  const loadMore = !hasRows ? null : loadMoreError ? (
    <View style={styles.loadMoreError} testID="record-load-more-error">
      <Text
        variant="caption"
        tone="danger"
        numberOfLines={2}
        role="alert"
        style={slot("loadMoreError", styles.loadMoreErrorText)}
      >
        {describeProblem(loadMoreError)}
      </Text>
      <Button
        variant="outline"
        size="sm"
        onPress={() => (onRetryLoadMore ?? table.loadMore)()}
        loading={loadingMore}
        disabled={refreshing}
        style={slot("loadMore")}
        testID="record-load-more-retry"
      >
        Retry
      </Button>
    </View>
  ) : table.hasMore ? (
    <Button
      variant="outline"
      size="sm"
      onPress={table.loadMore}
      loading={loadingMore}
      disabled={refreshing}
      style={slot("loadMore")}
      testID="record-load-more"
    >
      Load more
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
    <RecordCard
      key={getRowId(row)}
      {...propsOf(row, index)}
      rowActionsPlacement={rowActionsPlacement}
    />
  ));

  return (
    <View style={slot("root", styles.root, style)} onLayout={onLayout}>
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
              {clearsOnTop && clear}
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
              {clearsOnTop && clear}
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
                  onPress={() => onRetry()}
                  loading={refreshing || loadingMore}
                  testID="record-retry"
                >
                  Try again
                </Button>
              )
            }
            style={slot("errorBanner")}
          >
            {`${message} You still see the ${noun.plural} from before.`}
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
            listProps={listProps}
            columns={columns}
            rows={visibleRows}
            slot={slot}
            extras={[
              ...(selectable ? [getSelectWidth(touch)] : []),
              ...(rowActions ? [rowActionsWidth] : []),
            ]}
            indent={
              visibleRows.reduce(
                (most, row) => Math.max(most, depthOf(row)),
                0,
              ) * indentStep
            }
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
                    endsFrame={
                      hideFooter &&
                      !summaryRow &&
                      index === visibleRows.length - 1
                    }
                  />
                ))}
                {summaryRow && visibleRows.length > 0 && (
                  <SummaryRow
                    columns={columns}
                    values={summaryRow}
                    slot={slot}
                    hasSelect={selectable}
                    rowActionsWidth={rowActions ? rowActionsWidth : null}
                    layoutOf={layoutOf}
                    endsFrame={hideFooter}
                  />
                )}
              </>
            )}
          </TableGrid>
          {visibleRows.length === 0 && emptyContent()}
          {hasFooter ? (
            drawFooter(true)
          ) : hideFooter ? null : (
            <TableFooter slot={slot}>
              {count}
              {updating}
              {clear}
              <View style={styles.footerEnd}>{loadMore}</View>
            </TableFooter>
          )}
        </View>
      ) : (
        <View aria-busy={loading || refreshing} style={styles.cards}>
          {hasCardsHeader && (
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
              {countsOnTop && count}
              {updating}
              {controls.sort && visibleRows.length > 0 && (
                <>
                  {(countsOnTop || updating) && (
                    <Text variant="caption" tone="subtle" aria-hidden>
                      ·
                    </Text>
                  )}
                  <SortButton
                    sort={controls.sort}
                    slot={slot}
                    openTray={() => filterState?.controls?.openTray() ?? false}
                  />
                </>
              )}
              <View style={styles.cardsHeaderEnd}>
                {clear}
                {cardsRefresh && <RefreshButton refresh={cardsRefresh} quiet />}
              </View>
            </View>
          )}
          <View
            {...listProps}
            role="list"
            aria-label={ariaLabel}
            testID="record-cards"
          >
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
          {summaryRow && visibleRows.length > 0 && (
            <SummaryCard columns={columns} values={summaryRow} slot={slot} />
          )}
          {hasFooter && (
            <View style={slot("surface", styles.surface)}>
              {drawFooter(false)}
            </View>
          )}
          {!hasFooter && !hideFooter && !countsOnTop && (
            <View style={slot("footer", styles.cardsFooter)}>
              {count}
              <View style={styles.footerEnd}>{loadMore}</View>
            </View>
          )}
        </View>
      )}

      {selectable && (
        <BulkBar
          visible={selection.selectedIds.length > 0}
          selection={selection}
          actions={bulkActions}
          noun={noun}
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
  listProps,
  columns,
  rows,
  slot,
  extras,
  indent,
  children,
}: {
  label: string;
  /** From `useRowNavigation`. */
  listProps: object;
  columns: readonly RecordColumn<Row>[];
  rows: readonly Row[];
  slot: SlotResolver<"RecordTable">;
  /** Widths of the select box and the row's actions. */
  extras: readonly number[];
  indent: number;
  children: (layoutOf: (column: RecordColumn<Row>) => ViewStyle) => ReactNode;
}) => {
  const styles = useStyles();
  const { width, fadeStyle, scrollProps } = useScrollFade();
  const { minWidth, columns: cells } = getTableLayout({
    columns,
    rows,
    extras,
    indent,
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
        {...listProps}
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

const format = (count: number) => count.toLocaleString("en-US");
type Noun = ReturnType<typeof resolveNoun>;
const countRecords = (count: number, { singular, plural }: Noun) =>
  `${format(count)} ${count === 1 ? singular : plural}`;

/** For rows in memory: how many match, and how many of those show. */
const describeMatches = (
  shown: number,
  matching: number,
  total: number,
  noun: Noun,
) => {
  if (shown < matching)
    return `Showing ${format(shown)} of ${format(matching)} ${matching < total ? "matching " : ""}${noun.plural}`;
  return matching === total
    ? countRecords(total, noun)
    : `${format(matching)} of ${format(total)} ${noun.plural}`;
};

/** For rows from a server, which may not say how many there are. */
const describeLoaded = (
  loaded: number,
  total: number | undefined,
  hasMore: boolean,
  noun: Noun,
) => {
  if (total !== undefined && loaded < total)
    return `Showing ${format(loaded)} of ${format(total)} ${noun.plural}`;
  const count = countRecords(loaded, noun);
  return hasMore ? `${count} loaded` : count;
};

const Loading = ({
  slot,
  noun,
}: {
  slot: SlotResolver<"RecordTable">;
  noun: string;
}) => {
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
        {`Loading ${noun}`}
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
      cardsFooter: {
        // A lone count sits in the middle too.
        alignContent: "center",
        alignItems: "center",
        columnGap: spacing.md,
        flexDirection: "row",
        flexWrap: "wrap",
        minHeight: 44,
        rowGap: spacing.sm,
      },
      footerEnd: { flexShrink: 1, marginLeft: "auto", maxWidth: "100%" },
      count: { flexShrink: 1 },
      loadMoreError: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.md,
      },
      loadMoreErrorText: { flexShrink: 1 },
      loading: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.md,
        justifyContent: "center",
        minHeight: 160,
      },
      footerContent: {
        paddingHorizontal: space(spacing.lg),
        paddingVertical: space(spacing.md),
      },
      footerDivided: {
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
      },
      footer: {
        // A lone count sits in the middle too.
        alignContent: "center",
        alignItems: "center",
        backgroundColor: colors.surfaceSubtle,
        borderBottomLeftRadius: corner,
        borderBottomRightRadius: corner,
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        columnGap: spacing.md,
        flexDirection: "row",
        flexWrap: "wrap",
        rowGap: spacing.xs,
        minHeight: tableHeader + spacing.xs,
        paddingVertical: spacing.xs,
      },
    };
  },
);
