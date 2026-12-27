"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createThemedStyles, Drawer, FilterBar, KeyboardSafeView, Presence, RecordTable, resolveSlotStyles, ScreenHeader, useControllableState, useFilterBar, useOwnWidth, useResponsive, useTableDisplay, useTheme, } from "../ui/index.js";
import { useRef, useState } from "react";
import { Platform, View } from "react-native";
/** From this width, an open record fits beside the list. */
const paneMinWidth = 880;
/**
 * A whole screen for one list: header, filters, table and the open record. It
 * fills its parent and scrolls by itself, so do not put it in a scroll view.
 */
export const DataScreen = ({ list, header, columns, columnsBesideDetail = columns, facets = [], searchPlaceholder, getRowLabel, renderDetail, getDetailTitle = () => "Details", activeRowId: controlledId, initialActiveRowId = null, onActiveRowIdChange, activeRow, detailWidth = 420, display: displayOptions, refreshable = true, children, tableProps, filterBarProps, styles: slotStyles, style, }) => {
    const styles = useStyles();
    const { motion } = useTheme();
    const { isWide } = useResponsive();
    const { width, onLayout } = useOwnWidth();
    const [activeId, setActiveId] = useControllableState(controlledId, initialActiveRowId, onActiveRowIdChange);
    const filters = useFilterBar({
        facets,
        search: list.search,
        onSearchChange: list.setSearch,
        selection: list.filters,
        onSelectionChange: list.setFilters,
    });
    const display = useTableDisplay({ columns, ...displayOptions });
    const { getRowId } = list.tableProps;
    const find = (rows) => rows.find((row) => getRowId(row) === activeId);
    // An open record stays open when a new search drops it from the list. The
    // overlay also needs it after closing, while it slides away.
    const [last, setLast] = useState(null);
    const found = find(list.rows) ?? (activeRow ? find([activeRow]) : undefined);
    if (found !== undefined && found !== last)
        setLast(found);
    const shown = found ?? last;
    const isOpen = activeId !== null && shown !== null && getRowId(shown) === activeId;
    const beside = width >= paneMinWidth;
    // The panel is not a dialog, so nothing else gives the focus back to its row.
    const opener = useRef(null);
    // A record that is open from the start, as from a link, is in place already.
    const [wasOpened, setOpened] = useState(false);
    const open = (row) => {
        setOpened(true);
        // Phones have neither global, and naming a missing one throws.
        const focused = Platform.OS === "web" &&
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
        if (beside)
            opener.current?.focus();
    };
    const draw = (row, presentation) => (_jsx(View, { style: styles.fill, children: renderDetail?.(row, { close, presentation }) }, getRowId(row)));
    return (_jsxs(View, { style: resolveSlotStyles("root", {
            base: styles.root,
            styles: slotStyles,
            style,
        }), onLayout: onLayout, testID: "data-screen", children: [_jsxs(KeyboardSafeView, { onRefresh: refreshable ? list.refetch : undefined, styles: {
                    content: resolveSlotStyles("content", {
                        base: [styles.content, isWide && styles.contentWide],
                        styles: slotStyles,
                    }),
                }, children: [_jsx(ScreenHeader, { count: list.totalCount, ...header }), _jsx(FilterBar, { searchPlaceholder: searchPlaceholder, ...filterBarProps, filters: filters, resultCount: list.totalCount }), children, _jsx(RecordTable, { "aria-label": header.title, getRowLabel: getRowLabel, onRowPress: renderDetail && open, ...tableProps, ...list.tableProps, columns: isOpen && beside ? columnsBesideDetail : columns, activeRowId: activeId, filterState: filters, display: displayOptions && display, onRefresh: refreshable ? list.tableProps.onRefresh : undefined })] }), renderDetail && shown !== null && beside && (_jsx(Presence, { visible: isOpen, animateOnMount: wasOpened, from: { opacity: 0, translateX: motion.distance.slide * 3 }, role: "complementary", "aria-label": getDetailTitle(shown), style: resolveSlotStyles("detail", {
                    base: [
                        styles.detail,
                        { width: detailWidth },
                        !isOpen && styles.detailLeaving,
                    ],
                    styles: slotStyles,
                }), testID: "data-screen-detail", children: draw(shown, "pane") })), renderDetail && shown !== null && !beside && (_jsx(Drawer, { visible: isOpen, onClose: close, title: getDetailTitle(shown), hideHeader: true, scrollable: false, size: "full", children: draw(shown, "overlay") }))] }));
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
