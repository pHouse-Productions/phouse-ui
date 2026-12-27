"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Columns3 from "lucide-react-native/icons/columns-3";
import LayoutGrid from "lucide-react-native/icons/layout-grid";
import RefreshCw from "lucide-react-native/icons/refresh-cw";
import Table2 from "lucide-react-native/icons/table-2";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { Button } from "./Button.js";
import { ChoiceRow } from "./ChoiceRow.js";
import { IconButton } from "./IconButton.js";
import { SegmentedControl } from "./SegmentedControl.js";
import { ToolPanel } from "./ToolPanel.js";
const viewOptions = [
    { value: "table", label: "Table", icon: Table2 },
    { value: "cards", label: "Cards", icon: LayoutGrid },
];
export const ViewSwitch = ({ display, iconOnly = false, }) => (_jsx(SegmentedControl, { "aria-label": "View", size: iconOnly ? "toolbar" : "sm", iconOnly: iconOnly, options: viewOptions, value: display.shownView, onValueChange: display.setView }));
/** A box for every column, and a way back to how the table started. */
export const ColumnList = ({ display }) => {
    const styles = useStyles();
    const { touch } = useResponsive();
    return (_jsxs(View, { role: "group", "aria-label": "Columns", style: touch ? styles.listTouch : styles.list, children: [display.columnOptions.map(({ key, label, visible, locked }) => (_jsx(ChoiceRow, { role: "checkbox", label: label, checked: visible, disabled: locked, onPress: () => display.toggleColumn(key), testID: `column-${key}` }, key))), _jsx(View, { style: styles.reset, children: _jsx(Button, { size: "sm", variant: "ghost", fullWidth: true, disabled: !display.isCustomized, onPress: display.reset, testID: "display-reset", children: "Reset to defaults" }) })] }));
};
/** Filter chips beside it use the same weight. */
const likeChips = { label: { fontWeight: "500" } };
const directions = [
    { value: "asc", label: "Ascending" },
    { value: "desc", label: "Descending" },
];
export const DirectionSwitch = ({ sort, short = false, }) => {
    const { value, onChange } = sort;
    if (!value)
        return null;
    return (_jsx(SegmentedControl, { "aria-label": "Sort direction", size: "sm", fullWidth: !short, options: short
            ? [
                { value: "asc", label: "Asc" },
                { value: "desc", label: "Desc" },
            ]
            : directions, value: value.direction, onValueChange: (direction) => onChange({ ...value, direction }) }));
};
/** The columns to sort by, and which way. */
export const SortList = ({ sort, onChosen, }) => {
    const styles = useStyles();
    const { touch } = useResponsive();
    const { options, value, onChange } = sort;
    return (_jsxs(View, { style: touch ? styles.listTouch : styles.list, children: [value && (_jsx(View, { style: styles.direction, children: _jsx(DirectionSwitch, { sort: sort }) })), _jsxs(View, { role: "radiogroup", "aria-label": "Sort by", children: [sort.canReset && (_jsx(ChoiceRow, { role: "radio", label: "Default order", checked: value === null, onPress: () => {
                            onChange(null);
                            onChosen?.();
                        }, testID: "sort-default" })), options.map(({ key, label }) => (_jsx(ChoiceRow, { role: "radio", label: label, checked: key === value?.key, onPress: () => {
                            onChange({ key, direction: value?.direction ?? "asc" });
                            onChosen?.();
                        }, testID: `sort-${key}` }, key)))] })] }));
};
/** Columns, view and refresh, at the end of a toolbar. */
export const TableTools = ({ display, refresh, narrow = false, }) => {
    const styles = useStyles();
    if (!display && !refresh)
        return null;
    return (_jsxs(View, { role: "group", "aria-label": "Table options", style: styles.tools, children: [display && (_jsx(ToolPanel, { title: "Columns", testID: "columns-panel", trigger: (props) => narrow ? (_jsx(IconButton, { ...props, icon: Columns3, "aria-label": "Columns", variant: "outline", size: "toolbar", testID: "table-columns" })) : (_jsx(Button, { ...props, leftIcon: Columns3, variant: "outline", size: "toolbar", styles: likeChips, testID: "table-columns", children: "Columns" })), children: _jsx(ColumnList, { display: display }) })), display && _jsx(ViewSwitch, { display: display, iconOnly: true }), refresh && _jsx(RefreshButton, { refresh: refresh })] }));
};
export const RefreshButton = ({ refresh, quiet = false, }) => (_jsx(IconButton, { icon: RefreshCw, "aria-label": "Refresh", variant: quiet ? "ghost" : "outline", size: "toolbar", loading: refresh.refreshing, onPress: () => refresh.onRefresh(), testID: "table-refresh" }));
const useStyles = createThemedStyles(({ density, spacing }) => {
    // Boxes line up with the sheet's title, like the options of a filter.
    const side = getDensityScale(density).space(spacing.xl);
    return {
        tools: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
        list: { padding: spacing.xs },
        listTouch: {
            paddingBottom: spacing.md,
            paddingHorizontal: Math.max(0, side - spacing.sm),
        },
        reset: { paddingTop: spacing.xs },
        direction: { flexDirection: "row", padding: spacing.sm },
    };
});
