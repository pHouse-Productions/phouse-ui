"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useEffectEvent, useId, useRef, useState, } from "react";
import { Pressable, ScrollView, View, } from "react-native";
import { useAiFormFill, } from "../hooks/useAiFormFill.js";
import { useRecordForm, } from "../hooks/useRecordForm.js";
import { keyboardScrollProps } from "../keyboard/keyboard.js";
import { KeyboardToolbar } from "../keyboard/KeyboardToolbar.js";
import { KeyboardStickyFooter } from "../keyboard/KeyboardStickyFooter.js";
import { useFocusChain } from "../keyboard/useFocusChain.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { AiFillBar } from "./AiFillBar.js";
import { describeDraftValue } from "./aiFillModel.js";
import { Badge } from "./Badge.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Chevron } from "./Chevron.js";
import { Collapsible } from "./Collapsible.js";
import { getClearedNames } from "./fieldOrder.js";
import { ActionRow } from "./overlayParts.js";
import { FormControl } from "./RecordFormControl.js";
import { RecordFormRows } from "./RecordFormRows.js";
import { applyFormMode, areValuesEqual, getRows, isFieldVisible, resolveFields, validateDraft, } from "./recordFormModel.js";
import { ResponsiveGrid } from "./ResponsiveGrid.js";
import { Text } from "./Text.js";
/** A form driven from outside submits by itself. */
const noSubmit = () => undefined;
/** Return starts a new line in these. */
const isMultiline = (field) => field.kind === undefined &&
    (field.type === "textarea" || field.type === "markdown");
/** Fields someone types in. Pickers, switches and custom fields skip the text chain. */
const isTextField = (field) => field.kind === "money" ||
    isMultiline(field) ||
    (field.kind === undefined &&
        (field.type === "text" ||
            field.type === "email" ||
            field.type === "number"));
/** One stop for the keyboard. A row's field is known by its path. */
const toChainField = (field, name) => ({
    name,
    disabled: field.disabled,
    multiline: isMultiline(field),
    isText: isTextField(field),
});
const hasPreviousValue = (value) => value !== undefined &&
    value !== null &&
    value !== "" &&
    !(Array.isArray(value) && value.length === 0);
const collectFields = (givenFields, sections) => {
    if (!sections)
        return givenFields ?? [];
    const byName = new Map();
    for (const field of givenFields ?? [])
        byName.set(field.name, field);
    const ordered = [];
    const seen = new Set();
    const push = (field) => {
        if (seen.has(field.name))
            return;
        seen.add(field.name);
        ordered.push(field);
    };
    for (const section of sections) {
        for (const item of section.fields) {
            if (typeof item === "string") {
                const found = byName.get(item);
                if (found)
                    push(found);
            }
            else {
                byName.set(item.name, item);
                push(item);
            }
        }
    }
    for (const field of givenFields ?? [])
        push(field);
    return ordered;
};
const initialSectionOpenMap = (sections) => {
    if (!sections)
        return {};
    const map = {};
    sections.forEach((section, index) => {
        if (section.collapsed !== undefined)
            map[index] = !section.collapsed;
    });
    return map;
};
export const RecordForm = ({ onCancel, submitLabel = "Save", cancelLabel = "Cancel", onAiFill, aiFill, renderField, columns, scrollRef, scrollEnabled, footerSlot, pinnedFooter = false, renderLayout, afterSavePending = false, onDirtyChange, keyboardToolbar = true, waitingFor, children, form: givenForm, onSubmit = noSubmit, styles: slotStyles, style, fields: givenFields, sections, ...options }) => {
    const styles = useStyles();
    const slot = useSlots("RecordForm", slotStyles);
    const { isWide, touch } = useResponsive();
    const { density, spacing } = useTheme();
    const gap = getDensityScale(density).space(spacing.lg);
    const flatFields = collectFields(givenFields, sections);
    const ownForm = useRecordForm({
        ...options,
        fields: flatFields,
        onSubmit,
    });
    const form = givenForm ?? ownForm;
    // A form driven from outside does not know about `extraDirty` given here.
    const isDirty = form.isDirty || Boolean(options.extraDirty);
    const reportDirty = useEffectEvent((dirty) => onDirtyChange?.(dirty));
    useEffect(() => {
        if (!isDirty)
            return;
        reportDirty(true);
        return () => reportDirty(false);
    }, [isDirty]);
    const { mode: aiFillMode, mapValue, ...aiFillBarProps } = aiFill ?? {};
    const mode = options.mode ?? form.mode ?? "create";
    const fields = applyFormMode(resolveFields(options.schema, flatFields), mode);
    const fieldByName = new Map(fields.map((field) => [field.name, field]));
    const visibleFields = fields.filter((field) => isFieldVisible(field, form.draft));
    const [openSections, setOpenSections] = useState(() => initialSectionOpenMap(sections));
    const ai = useAiFormFill({
        fields,
        values: form.draft,
        onChange: form.setValue,
        onAiFill,
        mapValue,
        mode: aiFillMode,
        defaultValues: form.seededValues,
    });
    // Nobody can accept a suggestion on a field that another answer took away.
    const lostSuggestion = fields.find(({ name }) => ai.proposals[name] !== undefined &&
        !visibleFields.some((field) => field.name === name))?.name;
    useEffect(() => {
        if (lostSuggestion !== undefined)
            ai.undoField(lostSuggestion);
    }, [lostSuggestion]);
    const prevResetCount = useRef(form.resetCount);
    useEffect(() => {
        if (form.resetCount === prevResetCount.current)
            return;
        prevResetCount.current = form.resetCount;
        ai.reset();
        setOpenSections(initialSectionOpenMap(sections));
    }, [form.resetCount]);
    // A suggestion nobody has checked must never be saved.
    const needsReview = ai.pendingCount > 0;
    const openSectionsWithErrors = (firstInvalidName) => {
        if (!sections)
            return;
        const check = validateDraft(options.schema, fields, form.draft);
        const invalidRoots = new Set([firstInvalidName]);
        if (!check.success) {
            for (const path of Object.keys(check.errors)) {
                const rootName = path.split(".")[0];
                if (rootName)
                    invalidRoots.add(rootName);
            }
        }
        setOpenSections((current) => {
            let changed = false;
            const next = { ...current };
            sections.forEach((section, index) => {
                if (section.collapsed === undefined)
                    return;
                const hasInvalid = section.fields.some((item) => invalidRoots.has(typeof item === "string" ? item : item.name));
                if (hasInvalid && !next[index]) {
                    next[index] = true;
                    changed = true;
                }
            });
            return changed ? next : current;
        });
    };
    const submit = () => {
        if (needsReview || ai.isFilling || waitingFor)
            return;
        void form.handleSubmit({
            onInvalid: (name, path) => {
                openSectionsWithErrors(name);
                chain.focus(path ?? name);
            },
        });
    };
    const chain = useFocusChain({
        fields: visibleFields.flatMap((field) => field.kind === "rows"
            ? getRows(form.draft[field.name]).flatMap((_row, index) => field.fields.map((inner) => ({
                ...toChainField(inner, `${field.name}.${index}.${inner.name}`),
                disabled: field.disabled || inner.disabled,
            })))
            : [toChainField(field, field.name)]),
        onDone: submit,
        // With a real keyboard, Enter submits a form and Tab moves on.
        moveOnReturn: touch,
    });
    const change = (name, value) => {
        if (!areValuesEqual(form.draft[name], value))
            // The form clears these, so what was in them no longer counts.
            for (const dependent of getClearedNames(fields, name)) {
                ai.acceptField(dependent);
                ai.unmarkUserEdited(dependent);
            }
        // Typing over a suggestion makes it the person's own value.
        ai.markUserEdited(name);
        ai.acceptField(name);
        form.setValue(name, value);
    };
    const renderFormField = (field) => {
        const proposal = ai.proposals[field.name];
        const isLocked = form.isSubmitting || field.disabled === true;
        const note = typeof field.note === "function"
            ? field.note(form.draft, mode)
            : field.note;
        return (_jsxs(View, { testID: `field-wrapper-${field.name}`, style: slot([
                "field",
                field.fullWidth === true && "fieldFullWidth",
                proposal !== undefined && "fieldSuggested",
            ], [
                styles.field,
                field.fullWidth && styles.fieldFullWidth,
                proposal && styles.fieldSuggested,
            ]), children: [field.kind === "rows" ? (_jsx(RecordFormRows, { field: field, value: form.draft[field.name], errors: form.errors, disabled: isLocked, mode: mode, renderField: renderField, onChange: (rows) => change(field.name, rows), 
                    // The form keeps messages by path, such as "lines.0.amount".
                    onBlur: (path) => form.blurField(path), getInputProps: chain.getInputProps, slot: slot })) : (_jsx(FormControl, { field: field, draft: form.draft, error: form.errors[field.name], disabled: isLocked, renderField: renderField, onChange: (value) => change(field.name, value), onBlur: () => form.blurField(field.name), inputProps: chain.getInputProps(field.name) })), note && (_jsx(Text, { variant: "caption", tone: "muted", style: slot("note", styles.note), testID: `note-${field.name}`, children: note })), _jsx(Collapsible, { open: proposal !== undefined, gap: proposal ? spacing.sm : 0, unmountOnCollapse: true, children: proposal && (_jsx(SuggestionRow, { field: field, proposal: proposal, slot: slot, onAccept: () => ai.acceptField(field.name), onUndo: () => ai.undoField(field.name) })) })] }, field.name));
    };
    const renderFieldList = (list, keyPrefix = "grid") => {
        if (!columns)
            return list.map(renderFormField);
        const runs = [];
        for (const field of list) {
            const prev = runs.at(-1);
            if (field.fullWidth)
                runs.push({ full: true, field });
            else if (prev && !prev.full)
                prev.fields.push(field);
            else
                runs.push({ full: false, fields: [field] });
        }
        return runs.map((run, index) => run.full ? (renderFormField(run.field)) : (_jsx(ResponsiveGrid, { columns: columns, measure: "container", children: run.fields.map(renderFormField) }, `${keyPrefix}-${index}`)));
    };
    const renderFields = () => {
        if (!sections)
            return renderFieldList(visibleFields);
        return sections.map((section, index) => {
            const sectionFields = section.fields
                .map((item) => fieldByName.get(typeof item === "string" ? item : item.name))
                .filter((field) => field !== undefined && isFieldVisible(field, form.draft));
            if (sectionFields.length === 0)
                return null;
            const body = renderFieldList(sectionFields, `s${index}-grid`);
            if (!section.title && section.collapsed === undefined) {
                return (_jsx(View, { testID: `form-section-${index}`, style: slot("section", styles.section), children: body }, `section-${index}`));
            }
            const isCollapsible = section.collapsed !== undefined;
            const isOpen = isCollapsible
                ? (openSections[index] ?? !section.collapsed)
                : true;
            return (_jsx(FormSection, { index: index, title: section.title ?? "More options", collapsible: isCollapsible, open: isOpen, gap: gap, slot: slot, onToggle: () => setOpenSections((current) => ({
                    ...current,
                    [index]: !(current[index] ?? !section.collapsed),
                })), children: body }, `section-${index}`));
        });
    };
    const actions = (_jsxs(ActionRow, { style: slot("actions", footerSlot && isWide ? styles.actionsTrailing : undefined), children: [onCancel && (_jsx(Button, { variant: "outline", onPress: () => onCancel(), disabled: form.isSubmitting, children: cancelLabel })), _jsx(Button, { onPress: submit, loading: form.isSubmitting, disabled: needsReview || ai.isFilling || Boolean(waitingFor), testID: "form-submit", children: submitLabel })] }));
    const content = (_jsxs(_Fragment, { children: [onAiFill && (_jsx(AiFillBar, { ...aiFillBarProps, fill: ai, disabled: form.isSubmitting })), renderFields(), children, keyboardToolbar && _jsx(KeyboardToolbar, { ...chain.getToolbarProps() })] }));
    const footer = (_jsxs(_Fragment, { children: [_jsx(Collapsible, { open: Boolean(form.submitError), gap: gap, unmountOnCollapse: true, children: form.submitError && _jsx(Banner, { tone: "danger", title: form.submitError }) }), _jsx(Collapsible, { open: needsReview, gap: gap, unmountOnCollapse: true, children: needsReview && (_jsx(Text, { variant: "label", tone: "muted", role: "status", children: "Accept or undo each suggestion to save." })) }), _jsx(Collapsible, { open: Boolean(waitingFor), gap: gap, unmountOnCollapse: true, children: waitingFor && (_jsx(Text, { variant: "label", tone: "muted", role: "status", children: waitingFor })) }), footerSlot ? (_jsxs(View, { style: slot("footer", isWide ? styles.footerWide : styles.footerNarrow), testID: "form-footer-slot", children: [_jsx(View, { style: styles.footerSlot, children: footerSlot }), actions] })) : (actions)] }));
    const plainForm = (inner) => (_jsx(View, { role: "form", style: slot("root", styles.form, style), children: inner }));
    if (renderLayout)
        return renderLayout({
            body: plainForm(content),
            footer: _jsx(View, { style: styles.footerStack, children: footer }),
            isDirty,
            isSubmitting: form.isSubmitting,
            afterSavePending,
        });
    if (pinnedFooter || scrollRef !== undefined || scrollEnabled !== undefined)
        return (_jsxs(View, { role: "form", style: slot("root", styles.scrollRoot, style), children: [_jsxs(ScrollView, { ...keyboardScrollProps, ref: scrollRef, scrollEnabled: scrollEnabled ?? true, style: styles.scrollBody, contentContainerStyle: [
                        styles.form,
                        pinnedFooter && styles.scrollPinned,
                    ], children: [content, !pinnedFooter && footer] }), pinnedFooter && (_jsx(KeyboardStickyFooter, { style: slot("pinnedFooter", [styles.pinned, styles.footerStack]), children: footer }))] }));
    return plainForm(_jsxs(_Fragment, { children: [content, footer] }));
};
const FormSection = ({ index, title, collapsible, open, gap, slot, onToggle, children, }) => {
    const styles = useStyles();
    const { colors } = useTheme();
    const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const contentId = useId();
    const heading = (_jsx(Text, { variant: "label", style: slot("sectionTitle", styles.sectionTitle), children: title }));
    if (!collapsible) {
        return (_jsxs(View, { testID: `form-section-${index}`, style: slot("section", [styles.section, styles.sectionDivider]), children: [_jsx(View, { role: "heading", ...webProps({ "aria-level": 3 }), style: slot("sectionHeader", styles.sectionHeader), children: heading }), _jsx(View, { style: slot("sectionContent", styles.sectionContent), children: children })] }));
    }
    return (_jsxs(View, { testID: `form-section-${index}`, style: slot("section", [styles.section, styles.sectionDivider]), children: [_jsx(View, { role: "heading", ...webProps({ "aria-level": 3 }), children: _jsxs(Pressable, { ...interactionProps, ...webProps({ "aria-controls": contentId }), role: "button", "aria-label": title, "aria-expanded": open, onPress: onToggle, testID: `form-section-toggle-${index}`, style: slot("sectionHeader", [
                        styles.sectionToggle,
                        hovered && styles.sectionToggleHovered,
                        pressed && styles.sectionTogglePressed,
                        focusRing,
                    ]), children: [heading, _jsx(Chevron, { open: open, size: 16, color: colors.textMuted, style: undefined })] }) }), _jsx(Collapsible, { open: open, gap: gap, slide: true, id: contentId, testID: `form-section-content-${index}`, children: _jsx(View, { role: "region", "aria-label": title, style: slot("sectionContent", styles.sectionContent), children: children }) })] }));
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
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => {
    const { space } = getDensityScale(density);
    return {
        scrollRoot: { alignSelf: "stretch", flex: 1, minHeight: 0 },
        scrollBody: { flex: 1, minHeight: 0 },
        form: {
            alignSelf: "stretch",
            gap: space(spacing.lg),
        },
        section: {
            alignSelf: "stretch",
            gap: space(spacing.lg),
        },
        sectionDivider: {
            borderTopColor: colors.border,
            borderTopWidth: borders.width,
            paddingTop: space(spacing.lg),
        },
        sectionHeader: {
            alignItems: "center",
            flexDirection: "row",
            justifyContent: "space-between",
        },
        sectionToggle: {
            alignItems: "center",
            borderRadius: radii.sm,
            flexDirection: "row",
            gap: spacing.sm,
            justifyContent: "space-between",
            marginHorizontal: -spacing.xs,
            marginVertical: -spacing.xs,
            paddingHorizontal: spacing.xs,
            paddingVertical: spacing.xs,
        },
        sectionToggleHovered: { backgroundColor: colors.surfaceHover },
        sectionTogglePressed: { backgroundColor: colors.surfacePressed },
        sectionTitle: { color: colors.text, fontWeight: "600" },
        sectionContent: {
            alignSelf: "stretch",
            gap: space(spacing.lg),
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
        scrollPinned: { paddingBottom: spacing.lg },
        note: { marginTop: spacing.xs },
        pinned: { paddingHorizontal: 0 },
        footerStack: { gap: space(spacing.md) },
    };
});
