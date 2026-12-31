"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { ActivityIndicator, View } from "react-native";
import { useResponsive } from "../platform/useResponsive.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { Button } from "./Button.js";
import { CheckMark } from "./CheckMark.js";
import { CreateRow, SearchStatus } from "./comboboxParts.js";
import { ClearButton } from "./filterChipParts.js";
import { OptionList } from "./Select.js";
import { Text } from "./Text.js";
/** The search, the count and the options to tick, in a popover or a sheet. */
export const FilterOptionList = ({ label, combobox, slot, searchable = true, searchPlaceholder = `Search ${label.toLowerCase()}`, emptyText, createLabel = (query) => `Create “${query}”`, canClear = true, onSelectAll, paging, }) => {
    const { colors, density } = useTheme();
    const styles = useStyles();
    const { touch } = useResponsive();
    const { multiple, options, pinnedCount, query, values } = combobox;
    const { isSearching, error, createError, canCreate } = combobox;
    // A short list says it all by itself: a count above it would only push it down.
    const hasActions = onSelectAll !== undefined ||
        (searchable && (multiple || (canClear && values.length > 0)));
    const hasMatches = options.length > pinnedCount;
    // Loading over a list that is there only turns a spinner in the search field.
    const showStatus = createError !== null || (isSearching ? !hasMatches : error !== null);
    return (_jsx(OptionList, { name: label, select: combobox, slot: slot, searchable: searchable, searchPlaceholder: searchPlaceholder, pinnedCount: pinnedCount, emptyText: isSearching || error || canCreate
            ? null
            : (emptyText ??
                (query.trim() === ""
                    ? pinnedCount > 0
                        ? null
                        : "Nothing to choose from"
                    : undefined)), searchAccessory: _jsxs(_Fragment, { children: [isSearching && hasMatches && (_jsx(ActivityIndicator, { size: 14, color: colors.textSubtle, "aria-label": "Searching" })), query !== "" && (_jsx(View, { style: styles.searchClear, children: _jsx(ClearButton, { label: `Clear ${label.toLowerCase()} search`, width: touch ? 44 : 28, onPress: () => combobox.setQuery("") }) }))] }), before: _jsxs(_Fragment, { children: [hasActions && (_jsxs(View, { style: slot("actions", [
                        styles.actions,
                        touch && styles.actionsTouch,
                    ]), children: [_jsx(Text, { variant: "caption", tone: "subtle", tabular: true, "aria-live": "polite", style: slot("actionsText", styles.actionsText), children: values.length === 0
                                ? "None selected"
                                : `${values.length} selected` }), onSelectAll && (_jsx(Button, { size: "sm", variant: "ghost", onPress: onSelectAll, styles: quietAction, children: "Select all" })), canClear && values.length > 0 && (_jsx(Button, { size: "sm", variant: "ghost", "aria-label": `Clear ${label.toLowerCase()}`, onPress: combobox.clear, styles: quietAction, testID: "filter-options-clear", children: "Clear" }))] })), showStatus && (_jsx(SearchStatus, { combobox: combobox, frameStyle: (base) => slot("status", base), textStyle: (base) => slot("statusText", base) }))] }), after: canCreate && (_jsx(CreateRow, { combobox: combobox, label: createLabel(query.trim()), frameStyle: (active, base) => slot(["createOption", active && "optionActive"], base), labelStyle: (base) => slot("createLabel", base) })), end: paging?.hasMore &&
            paging.onLoadMore &&
            // The first page has its own "Searching" line.
            (hasMatches || !isSearching || paging.loadingMore) && (_jsx(View, { style: slot("loadMore", styles.loadMore), children: _jsx(MoreOptions, { onLoadMore: paging.onLoadMore, loading: paging.loadingMore === true, 
                // The next page of a list that is being replaced helps nobody.
                disabled: isSearching, label: paging.loadMoreLabel }) })), renderMark: (selected) => (_jsx(View, { style: slot(["checkbox", selected && "checkboxSelected"], [
                styles.box,
                density === "dense" && !touch && styles.boxDense,
                !multiple && styles.boxRound,
                selected && styles.boxSelected,
            ]), children: _jsx(CheckMark, { checked: selected, size: 12, color: colors.onAccent, style: slot("check") }) })) }));
};
const MoreOptions = ({ onLoadMore, loading, disabled, label = "Load more", }) => {
    const running = useRef(false);
    useEffect(() => {
        running.current = false;
    }, [loading]);
    // Two presses can land before `loading` turns the button off.
    const loadOnce = async () => {
        if (loading || running.current)
            return;
        running.current = true;
        try {
            await onLoadMore();
        }
        finally {
            running.current = false;
        }
    };
    return (_jsx(Button, { size: "sm", variant: "outline", fullWidth: true, loading: loading, disabled: disabled && !loading, onPress: () => void loadOnce(), testID: "filter-options-load-more", children: label }));
};
/** Lists with more options than this get a search. */
const shortList = 7;
export const needsSearch = ({ searchable, isRemote, count, }) => searchable ?? (isRemote || count > shortList);
/** Fits a button into a line of small text. */
const quietAction = { root: { paddingHorizontal: 8 } };
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => ({
    searchClear: {
        alignSelf: "stretch",
        flexDirection: "row",
        marginRight: -spacing.sm,
    },
    actions: {
        alignItems: "center",
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
        flexDirection: "row",
        minHeight: getDensityScale(density).pointer.sm + spacing.xs,
        paddingLeft: spacing.md,
        paddingRight: spacing.xs,
    },
    actionsTouch: {
        minHeight: 48,
        paddingLeft: getDensityScale(density).space(spacing.xl),
        paddingRight: spacing.md,
    },
    actionsText: { flex: 1 },
    loadMore: {
        paddingHorizontal: spacing.xs,
        paddingVertical: spacing.sm,
    },
    box: {
        alignItems: "center",
        backgroundColor: colors.surface,
        borderColor: colors.controlBorder,
        borderRadius: radii.sm,
        // A little heavier than a frame, because the box is small.
        borderWidth: Math.max(1.5, borders.width),
        height: 18,
        justifyContent: "center",
        width: 18,
    },
    boxDense: { height: 16, width: 16 },
    boxRound: { borderRadius: radii.full },
    boxSelected: {
        backgroundColor: colors.accent,
        borderColor: colors.accent,
    },
}));
