"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { View } from "react-native";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { Button } from "./Button.js";
import { Combobox } from "./Combobox.js";
import { DateField } from "./DateField.js";
import { Input, TextArea } from "./Input.js";
import { Select } from "./Select.js";
import { Switch } from "./Switch.js";
import { Text } from "./Text.js";
import { TimeField } from "./TimeField.js";
/** The control for one field, whatever its kind. Rows have their own component. */
export const FormControl = ({ field, draft, error, disabled, renderField, onChange, onBlur, inputProps, path = field.name, }) => {
    const styles = useStyles();
    const value = draft[field.name];
    if (field.kind === "custom") {
        const renderer = field.renderField ?? renderField;
        return renderer
            ? renderer({ field, value, onChange, onBlur, error, disabled, draft })
            : null;
    }
    const text = typeof value === "string" ? value : "";
    const shared = {
        label: field.label,
        helperText: field.helperText,
        required: field.required,
        error,
        disabled,
    };
    const testID = `field-${path}`;
    if (field.kind === "money")
        return (_jsx(Input, { ...shared, ...inputProps, value: text, onChangeText: onChange, onBlur: onBlur, placeholder: field.placeholder ?? "0.00", tabular: true, inputMode: "decimal", autoComplete: "off", leftSlot: _jsx(Text, { tone: "subtle", style: styles.prefix, children: field.prefix ?? "$" }), testID: testID }));
    switch (field.type) {
        case "switch":
            return (_jsx(Switch, { label: field.label, description: field.helperText, value: value === true, onValueChange: onChange, disabled: disabled, testID: testID }));
        case "select": {
            const { optionsError, onRetryOptions } = field;
            // Choices from before stay usable while newer ones load.
            const isWaiting = field.loading === true && field.options.length === 0;
            return (_jsxs(View, { style: styles.select, children: [_jsx(Select, { ...shared, 
                        // Without choices, why there are none matters more than "Choose site".
                        error: (field.options.length === 0 && optionsError) ||
                            error ||
                            optionsError ||
                            undefined, disabled: disabled || isWaiting, options: field.options, value: text === "" ? null : text, onValueChange: onChange, onClose: onBlur, placeholder: isWaiting ? "Loading…" : field.placeholder, searchable: field.searchable, testID: testID }), optionsError && onRetryOptions && (_jsx(Button, { size: "sm", variant: "outline", "aria-label": `Load ${field.label.toLowerCase()} again`, onPress: () => onRetryOptions(), loading: field.loading, style: styles.retry, testID: `retry-${path}`, children: "Try again" }))] }));
        }
        case "combobox":
            return (_jsx(Combobox, { label: field.label, helperText: field.helperText, required: field.required, disabled: disabled, fieldError: error, value: text === "" ? null : text, onValueChange: (next) => onChange(next ?? ""), onOpenChange: (open) => {
                    if (!open)
                        onBlur();
                }, options: field.options, searchFn: field.searchFn, selectedOptions: field.selectedOptions, loading: field.loading, error: field.optionsError, onRetry: field.onRetryOptions, placeholder: field.placeholder, emptyText: field.emptyText, clearable: !field.required, testID: testID }));
        case "date":
            return (_jsx(DateField, { ...shared, value: text === "" ? null : text, onValueChange: (next) => onChange(next ?? ""), onClose: onBlur, placeholder: field.placeholder, min: field.min, max: field.max, today: field.today, stepper: field.stepper, clearable: !field.required, testID: testID }));
        case "time":
            return (_jsx(TimeField, { ...shared, value: text === "" ? null : text, onValueChange: (next) => onChange(next ?? ""), onClose: onBlur, placeholder: field.placeholder, min: field.min, max: field.max, stepMinutes: field.stepMinutes, clearable: !field.required, testID: testID }));
        case "textarea":
        case "markdown":
            return (_jsx(TextArea, { ...shared, ...(field.type === "markdown" && {
                    autoGrow: true,
                    // Pass "" to show nothing.
                    helperText: (field.helperText ?? "Markdown works here.") || undefined,
                }), ...inputProps, value: text, onChangeText: onChange, onBlur: onBlur, placeholder: field.placeholder, rows: field.rows, testID: testID }));
        // `RecordForm` has given every field a type by now.
        case undefined:
        case "text":
        case "email":
        case "number":
            return (_jsx(Input, { ...shared, ...inputProps, value: text, onChangeText: onChange, onBlur: onBlur, placeholder: field.placeholder, tabular: field.type === "number", inputMode: field.type === "number"
                    ? "decimal"
                    : field.type === "email"
                        ? "email"
                        : "text", autoCapitalize: field.type === "email" ? "none" : "sentences", autoComplete: field.type === "email" ? "email" : "off", leftSlot: field.type === "number" && field.prefix ? (_jsx(Text, { tone: "subtle", style: styles.prefix, children: field.prefix })) : undefined, testID: testID }));
    }
};
const useStyles = createThemedStyles(({ spacing }) => ({
    prefix: { fontSize: 14 },
    select: { gap: spacing.xs },
    retry: { alignSelf: "flex-start" },
}));
