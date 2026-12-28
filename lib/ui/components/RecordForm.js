"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { ScrollView, View } from "react-native";
import { useAiFormFill, } from "../hooks/useAiFormFill.js";
import { useRecordForm, } from "../hooks/useRecordForm.js";
import { keyboardScrollProps } from "../keyboard/keyboard.js";
import { KeyboardToolbar } from "../keyboard/KeyboardToolbar.js";
import { useFocusChain } from "../keyboard/useFocusChain.js";
import { useResponsive } from "../platform/useResponsive.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { AiFillBar } from "./AiFillBar.js";
import { describeDraftValue } from "./aiFillModel.js";
import { Badge } from "./Badge.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { DateField } from "./DateField.js";
import { Input, TextArea } from "./Input.js";
import { ActionRow } from "./overlayParts.js";
import { ResponsiveGrid } from "./ResponsiveGrid.js";
import { Select } from "./Select.js";
import { Switch } from "./Switch.js";
import { Text } from "./Text.js";
import { TimeField } from "./TimeField.js";
/** A form driven from outside submits by itself. */
const noSubmit = () => undefined;
/** Fields someone types in. Pickers, switches and custom fields skip the text chain. */
const isTextField = (field) => field.kind !== "custom" &&
    !["select", "switch", "date", "time"].includes(field.type);
const hasPreviousValue = (value) => value !== undefined &&
    value !== null &&
    value !== "" &&
    !(Array.isArray(value) && value.length === 0);
export const RecordForm = ({ onCancel, submitLabel = "Save", cancelLabel = "Cancel", onAiFill, aiFill, renderField, columns, scrollRef, scrollEnabled, footerSlot, keyboardToolbar = true, waitingFor, children, form: givenForm, onSubmit = noSubmit, styles: slotStyles, style, ...options }) => {
    const styles = useStyles();
    const slot = useSlots("RecordForm", slotStyles);
    const { isWide, touch } = useResponsive();
    const { density, spacing } = useTheme();
    const gap = getDensityScale(density).space(spacing.lg);
    const ownForm = useRecordForm({ ...options, onSubmit });
    const form = givenForm ?? ownForm;
    const { mode: aiFillMode, mapValue, ...aiFillBarProps } = aiFill ?? {};
    const ai = useAiFormFill({
        fields: options.fields,
        values: form.draft,
        onChange: form.setValue,
        onAiFill,
        mapValue,
        mode: aiFillMode,
    });
    const prevResetCount = useRef(form.resetCount);
    useEffect(() => {
        if (form.resetCount === prevResetCount.current)
            return;
        prevResetCount.current = form.resetCount;
        ai.reset();
    }, [form.resetCount]);
    // A suggestion nobody has checked must never be saved.
    const needsReview = ai.pendingCount > 0;
    const submit = () => {
        if (needsReview || ai.isFilling || waitingFor)
            return;
        void form.handleSubmit({ onInvalid: (name) => chain.focus(name) });
    };
    const chain = useFocusChain({
        fields: options.fields.map((field) => ({
            name: field.name,
            disabled: field.disabled,
            multiline: field.kind !== "custom" && field.type === "textarea",
            isText: isTextField(field),
        })),
        onDone: submit,
        // With a real keyboard, Enter submits a form and Tab moves on.
        moveOnReturn: touch,
    });
    const renderFormField = (field) => {
        const proposal = ai.proposals[field.name];
        return (_jsxs(View, { testID: `field-wrapper-${field.name}`, style: slot([
                "field",
                field.fullWidth === true && "fieldFullWidth",
                proposal !== undefined && "fieldSuggested",
            ], [
                styles.field,
                field.fullWidth && styles.fieldFullWidth,
                proposal && styles.fieldSuggested,
            ]), children: [_jsx(FormControl, { field: field, draft: form.draft, error: form.errors[field.name], disabled: form.isSubmitting || field.disabled === true, renderField: renderField, onChange: (value) => {
                        // Typing over a suggestion makes it the person's own value.
                        ai.markUserEdited(field.name);
                        ai.acceptField(field.name);
                        form.setValue(field.name, value);
                    }, onBlur: () => form.blurField(field.name), inputProps: chain.getInputProps(field.name) }), _jsx(Collapsible, { open: proposal !== undefined, gap: proposal ? spacing.sm : 0, unmountOnCollapse: true, children: proposal && (_jsx(SuggestionRow, { field: field, proposal: proposal, slot: slot, onAccept: () => ai.acceptField(field.name), onUndo: () => ai.undoField(field.name) })) })] }, field.name));
    };
    const renderFields = () => {
        if (!columns)
            return options.fields.map(renderFormField);
        const runs = [];
        for (const field of options.fields) {
            const prev = runs.at(-1);
            if (field.fullWidth)
                runs.push({ full: true, field });
            else if (prev && !prev.full)
                prev.fields.push(field);
            else
                runs.push({ full: false, fields: [field] });
        }
        return runs.map((run, index) => run.full ? (renderFormField(run.field)) : (_jsx(ResponsiveGrid, { columns: columns, measure: "container", children: run.fields.map(renderFormField) }, `grid-${index}`)));
    };
    const actions = (_jsxs(ActionRow, { style: slot("actions", footerSlot && isWide ? styles.actionsTrailing : undefined), children: [onCancel && (_jsx(Button, { variant: "outline", onPress: () => onCancel(), disabled: form.isSubmitting, children: cancelLabel })), _jsx(Button, { onPress: submit, loading: form.isSubmitting, disabled: needsReview || ai.isFilling || Boolean(waitingFor), testID: "form-submit", children: submitLabel })] }));
    const body = (_jsxs(_Fragment, { children: [onAiFill && (_jsx(AiFillBar, { ...aiFillBarProps, fill: ai, disabled: form.isSubmitting })), renderFields(), children, keyboardToolbar && _jsx(KeyboardToolbar, { ...chain.getToolbarProps() }), _jsx(Collapsible, { open: Boolean(form.submitError), gap: gap, unmountOnCollapse: true, children: form.submitError && _jsx(Banner, { tone: "danger", title: form.submitError }) }), _jsx(Collapsible, { open: needsReview, gap: gap, unmountOnCollapse: true, children: needsReview && (_jsx(Text, { variant: "label", tone: "muted", role: "status", children: "Accept or undo each suggestion to save." })) }), _jsx(Collapsible, { open: Boolean(waitingFor), gap: gap, unmountOnCollapse: true, children: waitingFor && (_jsx(Text, { variant: "label", tone: "muted", role: "status", children: waitingFor })) }), footerSlot ? (_jsxs(View, { style: slot("footer", isWide ? styles.footerWide : styles.footerNarrow), testID: "form-footer-slot", children: [_jsx(View, { style: styles.footerSlot, children: footerSlot }), actions] })) : (actions)] }));
    if (scrollRef !== undefined || scrollEnabled !== undefined) {
        return (_jsx(View, { role: "form", style: slot("root", styles.scrollRoot, style), children: _jsx(ScrollView, { ...keyboardScrollProps, ref: scrollRef, scrollEnabled: scrollEnabled ?? true, style: styles.scrollBody, contentContainerStyle: styles.form, children: body }) }));
    }
    return (_jsx(View, { role: "form", style: slot("root", styles.form, style), children: body }));
};
const SuggestionRow = ({ field, proposal: { previousValue, confidence, reason }, slot, onAccept, onUndo, }) => {
    const styles = useStyles();
    const prevText = hasPreviousValue(previousValue)
        ? describeDraftValue(field, previousValue)
        : "";
    const details = [
        prevText !== "" && `Was ${prevText}`,
        reason,
        confidence !== undefined && `${Math.round(confidence * 100)}% sure`,
    ].filter(Boolean);
    return (_jsxs(View, { style: slot("suggestion", styles.suggestion), testID: `suggestion-${field.name}`, children: [_jsxs(View, { style: styles.suggestionText, children: [_jsx(Badge, { size: "sm", tone: "accent", styles: { root: styles.suggestionBadge }, children: "AI suggested" }), details.length > 0 && (_jsx(Text, { variant: "caption", tone: "muted", style: styles.suggestionDetail, children: details.join(" · ") }))] }), _jsxs(View, { style: styles.suggestionActions, children: [_jsx(Button, { size: "sm", variant: "ghost", "aria-label": `Undo ${field.label}`, onPress: onUndo, testID: `undo-${field.name}`, children: "Undo" }), _jsx(Button, { size: "sm", variant: "outline", "aria-label": `Accept ${field.label}`, onPress: onAccept, testID: `accept-${field.name}`, children: "Accept" })] })] }));
};
const FormControl = ({ field, draft, error, disabled, renderField, onChange, onBlur, inputProps, }) => {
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
    const testID = `field-${field.name}`;
    switch (field.type) {
        case "switch":
            return (_jsx(Switch, { label: field.label, description: field.helperText, value: value === true, onValueChange: onChange, disabled: disabled, testID: testID }));
        case "select":
            return (_jsx(Select, { ...shared, options: field.options, value: text === "" ? null : text, onValueChange: onChange, onClose: onBlur, placeholder: field.placeholder, searchable: field.searchable, testID: testID }));
        case "date":
            return (_jsx(DateField, { ...shared, value: text === "" ? null : text, onValueChange: (next) => onChange(next ?? ""), onClose: onBlur, placeholder: field.placeholder, min: field.min, max: field.max, today: field.today, stepper: field.stepper, clearable: !field.required, testID: testID }));
        case "time":
            return (_jsx(TimeField, { ...shared, value: text === "" ? null : text, onValueChange: (next) => onChange(next ?? ""), onClose: onBlur, placeholder: field.placeholder, min: field.min, max: field.max, stepMinutes: field.stepMinutes, clearable: !field.required, testID: testID }));
        case "textarea":
            return (_jsx(TextArea, { ...shared, ...inputProps, value: text, onChangeText: onChange, onBlur: onBlur, placeholder: field.placeholder, rows: field.rows, testID: testID }));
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
const useStyles = createThemedStyles(({ colors, density, radii, spacing }) => ({
    scrollRoot: { alignSelf: "stretch", flex: 1, minHeight: 0 },
    scrollBody: { flex: 1, minHeight: 0 },
    form: {
        alignSelf: "stretch",
        gap: getDensityScale(density).space(spacing.lg),
    },
    field: { alignSelf: "stretch" },
    fieldFullWidth: { alignSelf: "stretch", width: "100%" },
    fieldSuggested: {
        backgroundColor: colors.accentSoft,
        borderLeftColor: colors.accent,
        borderLeftWidth: 3,
        borderRadius: radii.sm,
        gap: spacing.sm,
        padding: spacing.md,
    },
    suggestion: {
        alignItems: "center",
        columnGap: spacing.md,
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        rowGap: spacing.xs,
    },
    suggestionText: {
        alignItems: "center",
        columnGap: spacing.sm,
        flexDirection: "row",
        flexGrow: 1,
        flexShrink: 1,
        flexWrap: "wrap",
        rowGap: spacing.xs,
    },
    // The field around it already has the badge's own tint.
    suggestionBadge: { backgroundColor: colors.surface },
    suggestionDetail: { flexShrink: 1 },
    suggestionActions: { flexDirection: "row", gap: spacing.xs },
    footerWide: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.md,
        justifyContent: "space-between",
    },
    footerNarrow: { alignSelf: "stretch", gap: spacing.md },
    footerSlot: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
    actionsTrailing: { marginLeft: "auto" },
    prefix: { fontSize: 14 },
}));
