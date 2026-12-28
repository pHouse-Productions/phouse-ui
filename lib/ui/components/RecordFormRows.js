"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import Plus from "lucide-react-native/icons/plus";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useRef } from "react";
import { View } from "react-native";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { Button } from "./Button.js";
import { IconButton } from "./IconButton.js";
import { FormControl } from "./RecordFormControl.js";
import { createRow, getRows, } from "./recordFormModel.js";
import { ResponsiveGrid } from "./ResponsiveGrid.js";
import { Text } from "./Text.js";
/** Rows of the same fields, which someone adds, removes and puts in order. */
export const RecordFormRows = ({ field, value, errors, disabled, mode, renderField, onChange, onBlur, getInputProps, slot, }) => {
    const styles = useStyles();
    const { name, label, rowLabel = "Row", addLabel = `Add ${rowLabel.toLowerCase()}`, minRows = 0, maxRows = Infinity, } = field;
    const rows = getRows(value);
    // Each row keeps its key as it moves, so its controls keep their own state.
    const nextKey = useRef(0);
    const keys = useRef([]);
    while (keys.current.length < rows.length)
        keys.current.push(nextKey.current++);
    keys.current.length = rows.length;
    const move = (from, to) => {
        const moveIn = (items) => {
            const next = [...items];
            next.splice(to, 0, ...next.splice(from, 1));
            return next;
        };
        keys.current = moveIn(keys.current);
        onChange(moveIn(rows));
    };
    const remove = (index) => {
        keys.current.splice(index, 1);
        onChange(rows.filter((_row, at) => at !== index));
    };
    const error = errors[name];
    return (_jsxs(View, { role: "group", "aria-label": label, style: styles.root, children: [_jsxs(Text, { variant: "label", children: [label, field.required && _jsx(Text, { tone: "danger", children: " *" })] }), field.helperText && (_jsx(Text, { variant: "caption", tone: "muted", children: field.helperText })), rows.map((row, index) => {
                const path = `${name}.${index}`;
                const rowName = `${rowLabel} ${index + 1}`;
                return (_jsxs(View, { role: "group", "aria-label": rowName, style: slot("row", styles.row), testID: `row-${path}`, children: [_jsxs(View, { style: styles.rowHeader, children: [_jsx(Text, { variant: "caption", tone: "muted", style: styles.rowName, children: rowName }), field.reorderable && (_jsxs(_Fragment, { children: [_jsx(IconButton, { icon: ArrowUp, size: "sm", "aria-label": `Move ${rowName} up`, onPress: () => move(index, index - 1), disabled: disabled || index === 0 }), _jsx(IconButton, { icon: ArrowDown, size: "sm", "aria-label": `Move ${rowName} down`, onPress: () => move(index, index + 1), disabled: disabled || index === rows.length - 1 })] })), _jsx(IconButton, { icon: Trash2, size: "sm", "aria-label": `Remove ${rowName}`, onPress: () => remove(index), disabled: disabled || rows.length <= minRows })] }), _jsx(ResponsiveGrid, { columns: { sm: 1, md: Math.min(field.fields.length, 3) }, gap: "md", measure: "container", children: field.fields.map((inner) => {
                                const innerPath = `${path}.${inner.name}`;
                                const note = typeof inner.note === "function"
                                    ? inner.note(row, mode)
                                    : inner.note;
                                return (_jsxs(View, { children: [_jsx(FormControl, { field: inner, path: innerPath, draft: row, error: errors[innerPath], disabled: disabled || inner.disabled === true, renderField: renderField, onChange: (next) => onChange(rows.map((item, at) => at === index
                                                ? { ...item, [inner.name]: next }
                                                : item)), onBlur: () => onBlur(innerPath), inputProps: getInputProps(innerPath) }), note && (_jsx(Text, { variant: "caption", tone: "muted", style: slot("note", styles.note), children: note }))] }, inner.name));
                            }) }), errors[path] && (_jsx(Text, { variant: "caption", tone: "danger", role: "alert", children: errors[path] }))] }, keys.current[index]));
            }), error && (_jsx(Text, { variant: "caption", tone: "danger", role: "alert", children: error })), _jsx(Button, { size: "sm", variant: "outline", leftIcon: Plus, onPress: () => onChange([...rows, createRow(field, field.newRow)]), disabled: disabled || rows.length >= maxRows, style: styles.add, testID: `add-${name}`, children: addLabel })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, spacing }) => ({
    root: { alignSelf: "stretch", gap: spacing.sm },
    row: {
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        gap: spacing.xs,
        paddingBottom: getDensityScale(density).space(spacing.md),
        paddingTop: spacing.xs,
    },
    rowHeader: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
    rowName: { flex: 1 },
    note: { marginTop: spacing.xs },
    add: { alignSelf: "flex-start" },
}));
