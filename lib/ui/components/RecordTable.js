"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import Search from "lucide-react-native/icons/search";
import SearchX from "lucide-react-native/icons/search-x";
import { useContext } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View, } from "react-native";
import { PullToRefreshContext } from "../platform/PullToRefresh.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb, webStyle } from "../platform/web.js";
import { useRecordTable, } from "../hooks/useRecordTable.js";
import { useRowSelection } from "../hooks/useRowSelection.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { breakpoints } from "../tokens/scales.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { EmptyState } from "./EmptyState.js";
import { FilterPills } from "./FilterPills.js";
import { Input } from "./Input.js";
import { usePublishControls } from "./listControls.js";
import { RecordCard, SummaryCard } from "./recordCard.js";
import { alignmentOf } from "./recordColumn.js";
import { resolveNoun } from "./recordNoun.js";
import { getSelectWidth, HeaderCell, indentStep, isWords, SummaryRow, TableRow, useRowMetrics, } from "./recordRow.js";
import { SortButton } from "./recordSort.js";
import { BulkBar, SelectBox } from "./recordTableParts.js";
import { ResponsiveGrid, useOwnWidth } from "./ResponsiveGrid.js";
import { useScrollFade } from "./ScrollRow.js";
import { getTableLayout } from "./tableLayout.js";
import { RefreshButton, TableTools } from "./tableTools.js";
import { Text } from "./Text.js";
import { useRowNavigation } from "./useRowNavigation.js";
/**
 * Records in rows, or in cards on a phone. By default it searches, sorts and
 * pages `rows` itself. With `mode="server"` it shows `rows` as they are, and your
 * server does that work.
 */
export const RecordTable = ({ "aria-label": ariaLabel, rows, columns: allColumns, mode = "client", getRowId, getRowLabel, onRowPress, getRowHref, getRowDepth, summaryRow, loadMoreError, onRetryLoadMore, footerLabel, footer: ownFooter, hideFooter = false, responsiveBy = "viewport", recordNoun, activeRowId = null, keepActiveRowVisible = false, onActiveRowChange, rowActions, rowActionsPlacement = "corner", rowActionsWidth = 44, filterState, searchable = filterState === undefined, searchPlaceholder = "Search", filters = [], emptyState, loading = false, refreshing = false, loadingMore = false, error, onRetry, onRefresh, display, selectable = false, selectedIds, onSelectedIdsChange, bulkActions = [], styles: slotStyles, style, ...query }) => {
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
    const columns = allColumns.filter(({ key }) => !display?.hiddenColumns.includes(key));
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
    const controls = {
        sort: sortable.length === 0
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
        refresh: onRefresh && !canPull
            ? { onRefresh, refreshing: refreshing && !loadingMore }
            : null,
        noun: recordNoun ?? null,
    };
    usePublishControls(filterState?.controls, controls);
    const drawFooter = (divided) => (_jsx(View, { style: slot("footerContent", [
            styles.footerContent,
            divided && styles.footerDivided,
        ]), testID: "record-footer", children: isWords(footer) ? _jsx(Text, { tone: "muted", children: footer }) : footer }));
    const hasFooter = footer != null && footer !== false;
    if (!isServer && rows.length === 0 && !loading && message === null)
        return (_jsx(View, { style: slot("root", styles.root, style), onLayout: onLayout, children: _jsxs(View, { style: slot("surface", styles.surface), children: [emptyState ?? _jsx(EmptyState, { title: "Nothing here yet" }), hasFooter && drawFooter(true)] }) }));
    const shared = { columns, slot, onPress: onRowPress, rowActions };
    const depthOf = (row) => Math.max(0, getRowDepth?.(row) || 0);
    const propsOf = (row, index) => {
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
    const selectAll = selectable && (_jsx(SelectBox, { checked: selection.allState, label: selection.allState === true ? "Unselect all rows" : "Select all rows", slot: slot, inCard: view === "cards", onToggle: selection.toggleAll, testID: "select-all" }));
    const emptyContent = () => {
        if (loading || refreshing)
            return _jsx(Loading, { slot: slot, noun: noun.plural });
        if (message !== null)
            return (_jsx(EmptyState, { icon: CircleAlert, title: `The ${noun.plural} did not load`, description: message, action: onRetry && (_jsx(Button, { variant: "outline", size: "sm", onPress: () => onRetry(), testID: "record-retry", children: "Try again" })) }));
        if (isServer && !table.isFiltered)
            return emptyState ?? _jsx(EmptyState, { title: "Nothing here yet" });
        return (_jsx(EmptyState, { icon: SearchX, title: `No matching ${noun.plural}`, description: "Try a different search, or clear the filters.", action: _jsx(Button, { variant: "outline", size: "sm", onPress: table.resetFilters, children: "Clear search and filters" }) }));
    };
    const hasRows = visibleRows.length > 0;
    // A list that grows has one bar at its end: the count, then the way to more.
    const isPaged = isServer
        ? query.hasMore !== undefined || query.onLoadMore !== undefined
        : query.pageSize !== undefined;
    const count = (_jsx(Text, { variant: "caption", tone: "muted", tabular: true, numberOfLines: footerLabel === undefined ? 1 : 2, role: "status", testID: "record-summary", style: slot("summary", styles.count), children: footerLabel ??
            (isServer
                ? describeLoaded(visibleRows.length, query.totalCount, table.hasMore, noun)
                : describeMatches(visibleRows.length, filteredCount, table.totalCount, noun)) }));
    const updating = refreshing && hasRows && (_jsx(Text, { variant: "caption", tone: "subtle", style: slot("summary"), testID: "record-refreshing", children: "Updating" }));
    const countsOnTop = !isPaged && !hasFooter && !hideFooter;
    // The usual last bar has "Clear". Without that bar it moves to the toolbar.
    const clearsOnTop = (hasFooter || hideFooter) && view === "table";
    // A `FilterBar` has its own way to clear, so a second one would only confuse.
    const clear = !filterState && table.isFiltered && filteredCount > 0 && (_jsx(Button, { variant: "ghost", size: "sm", onPress: table.resetFilters, children: "Clear" }));
    // In a wide window the `FilterBar` has the refresh button.
    const cardsRefresh = !isWide && !isWindowWide && filterState && controls.refresh;
    // Without anything to say, the line would only leave a gap above the cards.
    const hasCardsHeader = countsOnTop ||
        updating ||
        clear ||
        cardsRefresh ||
        (visibleRows.length > 0 && (selectAll || controls.sort));
    const loadMore = !hasRows ? null : loadMoreError ? (_jsxs(View, { style: styles.loadMoreError, testID: "record-load-more-error", children: [_jsx(Text, { variant: "caption", tone: "danger", numberOfLines: 2, role: "alert", style: slot("loadMoreError", styles.loadMoreErrorText), children: describeProblem(loadMoreError) }), _jsx(Button, { variant: "outline", size: "sm", onPress: () => (onRetryLoadMore ?? table.loadMore)(), loading: loadingMore, disabled: refreshing, style: slot("loadMore"), testID: "record-load-more-retry", children: "Retry" })] })) : table.hasMore ? (_jsx(Button, { variant: "outline", size: "sm", onPress: table.loadMore, loading: loadingMore, disabled: refreshing, style: slot("loadMore"), testID: "record-load-more", children: "Load more" })) : null;
    const tools = !filterState && (display || controls.refresh) && (_jsx(TableTools, { display: controls.display, refresh: controls.refresh, narrow: !isWide }));
    const search = searchable && (_jsx(View, { style: isWide ? styles.searchWide : styles.searchNarrow, children: _jsx(Input, { size: "toolbar", "aria-label": searchPlaceholder, placeholder: searchPlaceholder, value: table.search, onChangeText: table.setSearch, leftIcon: Search, clearable: true, autoCorrect: false, autoCapitalize: "none", testID: "record-search" }) }));
    const pills = filters.map((filter) => (_jsx(FilterPills, { "aria-label": `Filter by ${filter.label.toLowerCase()}`, 
        // Counts of the loaded rows would look like counts of them all.
        options: isServer ? filter.options : table.getFilterOptions(filter), value: table.selection[filter.key] ?? null, onValueChange: (value) => table.setFilter(filter.key, value) }, filter.key)));
    // Keeps "Select all" above the boxes in a theme with its own card shape.
    const card = StyleSheet.flatten(slot("card", styles.card)) ?? {};
    const inset = Number(card.paddingHorizontal ?? card.padding ?? 0) +
        Number(card.borderLeftWidth ?? card.borderWidth ?? 0);
    const cards = visibleRows.map((row, index) => (_jsx(RecordCard, { ...propsOf(row, index), rowActionsPlacement: rowActionsPlacement }, getRowId(row))));
    return (_jsxs(View, { style: slot("root", styles.root, style), onLayout: onLayout, children: [(search || filters.length > 0 || tools) && (_jsx(View, { style: slot("toolbar", isWide ? styles.toolbarWide : styles.toolbarNarrow), children: isWide ? (_jsxs(_Fragment, { children: [search, pills, clearsOnTop && clear, tools && _jsx(View, { style: styles.tools, children: tools })] })) : (_jsxs(_Fragment, { children: [(search || tools) && (_jsxs(View, { style: styles.toolbarLine, children: [search, tools] })), pills, clearsOnTop && clear] })) })), _jsx(Collapsible, { open: message !== null && visibleRows.length > 0, gap: spacing.md, unmountOnCollapse: true, children: message !== null && visibleRows.length > 0 && (_jsx(Banner, { tone: "danger", title: "The list could not be updated", action: onRetry && (_jsx(Button, { variant: "outline", size: "sm", onPress: () => onRetry(), loading: refreshing || loadingMore, testID: "record-retry", children: "Try again" })), style: slot("errorBanner"), children: `${message} You still see the ${noun.plural} from before.` })) }), view === "table" ? (_jsxs(View, { "aria-busy": loading || refreshing, style: slot("surface", styles.surface), children: [_jsx(TableGrid, { label: ariaLabel, listProps: listProps, columns: columns, rows: visibleRows, slot: slot, extras: [
                            ...(selectable ? [getSelectWidth(touch)] : []),
                            ...(rowActions ? [rowActionsWidth] : []),
                        ], indent: visibleRows.reduce((most, row) => Math.max(most, depthOf(row)), 0) * indentStep, children: (layoutOf) => (_jsxs(_Fragment, { children: [_jsxs(View, { role: "row", style: slot("headerRow", styles.headerRow), children: [selectAll && (_jsx(View, { role: "columnheader", style: styles.selectCell, children: selectAll })), columns.map((column) => (_jsx(HeaderCell, { column: column, cell: layoutOf(column), sort: sort, slot: slot, onSort: () => table.toggleSort(column.key) }, column.key))), rowActions && (_jsx(View, { role: "columnheader", "aria-label": "Actions", style: { width: rowActionsWidth } }))] }), visibleRows.map((row, index) => (_jsx(TableRow, { ...propsOf(row, index), rowActionsWidth: rowActionsWidth, layoutOf: layoutOf, endsFrame: hideFooter &&
                                        !summaryRow &&
                                        index === visibleRows.length - 1 }, getRowId(row)))), summaryRow && visibleRows.length > 0 && (_jsx(SummaryRow, { columns: columns, values: summaryRow, slot: slot, hasSelect: selectable, rowActionsWidth: rowActions ? rowActionsWidth : null, layoutOf: layoutOf, endsFrame: hideFooter }))] })) }), visibleRows.length === 0 && emptyContent(), hasFooter ? (drawFooter(true)) : hideFooter ? null : (_jsxs(TableFooter, { slot: slot, children: [count, updating, clear, _jsx(View, { style: styles.footerEnd, children: loadMore })] }))] })) : (_jsxs(View, { "aria-busy": loading || refreshing, style: styles.cards, children: [hasCardsHeader && (_jsxs(View, { style: [
                            styles.cardsHeader,
                            touch && styles.cardsHeaderTouch,
                            selectable && visibleRows.length > 0 && { paddingLeft: inset },
                        ], children: [visibleRows.length > 0 && selectAll && (_jsx(View, { style: styles.cardsSelect, children: selectAll })), countsOnTop && count, updating, controls.sort && visibleRows.length > 0 && (_jsxs(_Fragment, { children: [(countsOnTop || updating) && (_jsx(Text, { variant: "caption", tone: "subtle", "aria-hidden": true, children: "\u00B7" })), _jsx(SortButton, { sort: controls.sort, slot: slot, openTray: () => filterState?.controls?.openTray() ?? false })] })), _jsxs(View, { style: styles.cardsHeaderEnd, children: [clear, cardsRefresh && _jsx(RefreshButton, { refresh: cardsRefresh, quiet: true })] })] })), _jsx(View, { ...listProps, role: "list", "aria-label": ariaLabel, testID: "record-cards", children: isWide ? (_jsx(ResponsiveGrid, { measure: "container", gap: "sm", columns: { sm: 1, md: 2, lg: 3 }, children: cards })) : (_jsx(View, { style: styles.cardList, children: cards })) }), visibleRows.length === 0 && (_jsx(View, { style: slot("surface", styles.surface), children: emptyContent() })), summaryRow && visibleRows.length > 0 && (_jsx(SummaryCard, { columns: columns, values: summaryRow, slot: slot })), hasFooter && (_jsx(View, { style: slot("surface", styles.surface), children: drawFooter(false) })), !hasFooter && !hideFooter && !countsOnTop && (_jsxs(View, { style: slot("footer", styles.cardsFooter), children: [count, _jsx(View, { style: styles.footerEnd, children: loadMore })] }))] })), selectable && (_jsx(BulkBar, { visible: selection.selectedIds.length > 0, selection: selection, actions: bulkActions, noun: noun, slot: slot }))] }));
};
/**
 * The table itself. Columns share its width, and it scrolls sideways when they
 * would get too narrow to read.
 */
const TableGrid = ({ label, listProps, columns, rows, slot, extras, indent, children, }) => {
    const styles = useStyles();
    const { width, fadeStyle, scrollProps } = useScrollFade();
    const { minWidth, columns: cells } = getTableLayout({
        columns,
        rows,
        extras,
        indent,
        ...useRowMetrics(slot),
    });
    const layoutOf = (column) => {
        const { floor = 0, flex = null } = cells.get(column.key) ?? {};
        return {
            alignItems: alignmentOf(column) === "right" ? "flex-end" : "flex-start",
            ...(flex === null
                ? { flexShrink: 0, width: floor }
                : { flex, minWidth: floor }),
        };
    };
    const fits = width !== null && width >= minWidth;
    return (_jsx(ScrollView, { ...scrollProps, scrollEnabled: !fits, style: [
            styles.scroll,
            fadeStyle,
            // A box that can scroll would keep the header from sticking to the page.
            fits && webStyle({ overflowX: "visible", overflowY: "visible" }),
        ], contentContainerStyle: isWeb || width === null
            ? { minWidth, width: "100%" }
            : { width: Math.max(minWidth, width) }, testID: "record-scroll", children: _jsx(View, { ...listProps, role: "table", "aria-label": label, style: styles.table, testID: "record-table", children: children(layoutOf) }) }));
};
/** The count and "Load more", under the rows and inside the same frame. */
const TableFooter = ({ slot, children, }) => {
    const styles = useStyles();
    const { padding } = useRowMetrics(slot);
    return (_jsx(View, { style: slot("footer", [
            styles.footer,
            { paddingHorizontal: padding / 2 },
        ]), children: children }));
};
const describeProblem = (error) => {
    const text = (typeof error === "string" ? error : error.message).trim();
    if (text === "")
        return "Something went wrong.";
    return /[.!?]$/.test(text) ? text : `${text}.`;
};
const format = (count) => count.toLocaleString("en-US");
const countRecords = (count, { singular, plural }) => `${format(count)} ${count === 1 ? singular : plural}`;
/** For rows in memory: how many match, and how many of those show. */
const describeMatches = (shown, matching, total, noun) => {
    if (shown < matching)
        return `Showing ${format(shown)} of ${format(matching)} ${matching < total ? "matching " : ""}${noun.plural}`;
    return matching === total
        ? countRecords(total, noun)
        : `${format(matching)} of ${format(total)} ${noun.plural}`;
};
/** For rows from a server, which may not say how many there are. */
const describeLoaded = (loaded, total, hasMore, noun) => {
    if (total !== undefined && loaded < total)
        return `Showing ${format(loaded)} of ${format(total)} ${noun.plural}`;
    const count = countRecords(loaded, noun);
    return hasMore ? `${count} loaded` : count;
};
const Loading = ({ slot, noun, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    return (_jsxs(View, { role: "status", style: slot("loading", styles.loading), testID: "record-loading", children: [_jsx(ActivityIndicator, { size: 18, color: colors.textSubtle }), _jsx(Text, { variant: "label", tone: "muted", children: `Loading ${noun}` })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => {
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
});
