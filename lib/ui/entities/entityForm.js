"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Combobox } from "../components/Combobox.js";
import { Input } from "../components/Input.js";
import { RecordForm } from "../components/RecordForm.js";
import { areValuesEqual, } from "../components/recordFormModel.js";
import { Select } from "../components/Select.js";
import { useRecordForm } from "../hooks/useRecordForm.js";
import { buildCreatePayload } from "../records/core/index.js";
import { createAfterSaveGuard, defaultAudienceMatcher, getEntityKey, isEntityInAudience, isFieldVisibleToViewer, isRowReadableByViewer, serializeKeyPart, } from "./core/index.js";
const resolveFieldBinding = (entry, name, hint) => {
    const direct = entry.bindings.fields?.[name];
    if (direct)
        return direct;
    if (hint?.format?.as === "custom") {
        return entry.bindings.customFormats?.[hint.format.id];
    }
    return undefined;
};
const SourceRefPickerControl = ({ renderProps, targetEntry, targetRef, widget, emptyLabel, placeholder, resolveSource, viewer, matchesAudience, }) => {
    const state = resolveSource(targetRef).useRows();
    const options = state.data
        .filter((row) => isRowReadableByViewer(targetEntry.entity, viewer, row, matchesAudience))
        .map((row) => ({
        value: getEntityKey(targetEntry.entity, row),
        label: targetEntry.entity.heading(row),
    }));
    return (_jsx(RefSelectInput, { renderProps: renderProps, options: options, widget: widget, emptyLabel: emptyLabel, placeholder: placeholder }));
};
const RefSelectInput = ({ renderProps, options, widget, emptyLabel, placeholder, }) => {
    const { field, value, onChange, onBlur, error, disabled } = renderProps;
    const text = typeof value === "string" ? value : "";
    if (!options) {
        return (_jsx(Input, { label: field.label, helperText: field.helperText, required: field.required, error: error, disabled: disabled, value: text, onChangeText: onChange, onBlur: onBlur, placeholder: placeholder ?? emptyLabel, testID: `field-${field.name}` }));
    }
    if (widget === "combobox") {
        return (_jsx(Combobox, { label: field.label, helperText: field.helperText, required: field.required, disabled: disabled, fieldError: error, value: text === "" ? null : text, onValueChange: (next) => onChange(next ?? ""), onOpenChange: (open) => {
                if (!open)
                    onBlur();
            }, options: options, placeholder: placeholder ?? emptyLabel, clearable: !field.required, testID: `field-${field.name}` }));
    }
    return (_jsx(Select, { label: field.label, helperText: field.helperText, required: field.required, error: error, disabled: disabled, options: options, value: text === "" ? null : text, onValueChange: (next) => onChange(next ?? ""), onClose: onBlur, placeholder: placeholder ?? emptyLabel, testID: `field-${field.name}` }));
};
const RefPickerControl = ({ renderProps, targetRef, widget, emptyLabel, placeholder, resolveEntity, resolveSource, useRefOptions, viewer, matchesAudience, }) => {
    const targetEntry = resolveEntity(targetRef);
    const inAudience = targetEntry
        ? isEntityInAudience(targetEntry.entity, viewer, matchesAudience)
        : true;
    const customOptions = inAudience ? useRefOptions?.(targetRef) : undefined;
    if (!inAudience) {
        return (_jsx(RefSelectInput, { renderProps: { ...renderProps, disabled: true }, options: [], widget: widget, emptyLabel: emptyLabel, placeholder: placeholder }));
    }
    if (customOptions !== undefined) {
        return (_jsx(RefSelectInput, { renderProps: renderProps, options: customOptions, widget: widget, emptyLabel: emptyLabel, placeholder: placeholder }));
    }
    if (targetEntry) {
        return (_jsx(SourceRefPickerControl, { renderProps: renderProps, targetEntry: targetEntry, targetRef: targetRef, widget: widget, emptyLabel: emptyLabel, placeholder: placeholder, resolveSource: resolveSource, viewer: viewer, matchesAudience: matchesAudience }));
    }
    return (_jsx(RefSelectInput, { renderProps: renderProps, options: undefined, widget: widget, emptyLabel: emptyLabel, placeholder: placeholder }));
};
const getSchemaShapeKeys = (schema, seen = new WeakSet()) => {
    if (typeof schema !== "object" || schema === null || seen.has(schema)) {
        return new Set();
    }
    seen.add(schema);
    const layer = schema;
    if (layer.shape)
        return new Set(Object.keys(layer.shape));
    if (typeof layer.innerType === "function") {
        return getSchemaShapeKeys(layer.innerType(), seen);
    }
    if (layer.in) {
        const inKeys = getSchemaShapeKeys(layer.in, seen);
        if (inKeys.size > 0)
            return inKeys;
    }
    if (layer.out) {
        const outKeys = getSchemaShapeKeys(layer.out, seen);
        if (outKeys.size > 0)
            return outKeys;
    }
    if (layer._def?.schema)
        return getSchemaShapeKeys(layer._def.schema, seen);
    if (layer._def?.in) {
        const inKeys = getSchemaShapeKeys(layer._def.in, seen);
        if (inKeys.size > 0)
            return inKeys;
    }
    if (layer._def?.out)
        return getSchemaShapeKeys(layer._def.out, seen);
    return new Set();
};
/**
 * Wraps a schema so required `fixed` parent keys that are declared on the
 * schema but omitted from form fields are injected before validation.
 * Undeclared keys are NOT injected (so strict schemas never reject them);
 * `buildCreatePayload` merges all `fixed` keys on submit.
 * Preserves Zod 3 & Zod 4 `.refine()` / `.transform()` relaxation via `__phouseRelax`.
 */
const extendWithFixed = (target, hiddenFixedObj) => {
    const inject = (value) => typeof value === "object" && value !== null && !Array.isArray(value)
        ? { ...value, ...hiddenFixedObj }
        : value;
    const ext = target;
    const baseProps = {
        _input: target._input,
        _output: target._output,
        safeParse: (value, params) => target.safeParse(inject(value), params),
        __phouseRelax: (relax) => extendWithFixed(relax(target), hiddenFixedObj),
        ...(ext.extend && {
            extend: (shape) => extendWithFixed(ext.extend(shape), hiddenFixedObj),
        }),
        ...(ext.safeExtend && {
            safeExtend: (shape) => extendWithFixed(ext.safeExtend(shape), hiddenFixedObj),
        }),
    };
    if ("shape" in target) {
        return { ...baseProps, shape: target.shape };
    }
    if ("innerType" in target && typeof target.innerType === "function") {
        return {
            ...baseProps,
            innerType: () => extendWithFixed(target.innerType(), hiddenFixedObj),
        };
    }
    if (ext.in) {
        return {
            ...baseProps,
            in: extendWithFixed(ext.in, hiddenFixedObj),
            out: ext.out,
        };
    }
    return baseProps;
};
const wrapSchemaWithFixed = (base, fixed, fieldNames) => {
    if (!fixed)
        return base;
    const shapeKeys = getSchemaShapeKeys(base);
    const hiddenFixed = Object.entries(fixed).filter(([key, val]) => !fieldNames.has(key) && val !== undefined && shapeKeys.has(key));
    if (hiddenFixed.length === 0)
        return base;
    return extendWithFixed(base, Object.fromEntries(hiddenFixed));
};
const toRecordFormField = (name, hint, binding, runtime, viewer, matchesAudience, locked) => {
    const base = {
        name,
        label: hint.label,
        helperText: hint.help,
        fullWidth: hint.width === "full" ? true : undefined,
        disabled: locked || hint.readOnly === true ? true : undefined,
        disabledOnEdit: hint.readOnly === "on-edit" ? true : undefined,
        when: hint.when,
        note: hint.note
            ? (draft) => hint.note(draft)
            : undefined,
    };
    // A cleared reference is no reference. Where null is allowed, save that.
    const blankAsNull = hint.format?.as === "ref" ? true : undefined;
    // Escape-hatch level (a): per-field custom editor rendered as JSX element.
    if (binding?.editor) {
        const Editor = binding.editor;
        return {
            ...base,
            kind: "custom",
            blankAsNull,
            renderField: (renderProps) => _jsx(Editor, { ...renderProps }),
        };
    }
    const format = hint.format;
    const widget = hint.widget;
    if (widget === "custom" || format?.as === "custom") {
        return { ...base, kind: "custom", blankAsNull };
    }
    if (widget === "money" || format?.as === "money") {
        return { ...base, kind: "money", placeholder: hint.placeholder };
    }
    if (widget === "switch" || format?.as === "boolean") {
        return { ...base, type: "switch" };
    }
    if (widget === "date" || format?.as === "date") {
        return { ...base, type: "date", placeholder: hint.placeholder };
    }
    if (format?.as === "markdown") {
        return {
            ...base,
            type: "markdown",
            fullWidth: hint.width === "half" ? false : true,
            placeholder: hint.placeholder,
        };
    }
    if (widget === "textarea" || format?.as === "multiline") {
        return { ...base, type: "textarea", placeholder: hint.placeholder };
    }
    if (format?.as === "ref") {
        const refWidget = widget === "combobox" ? "combobox" : "select";
        return {
            ...base,
            kind: "custom",
            blankAsNull,
            defaultValue: "",
            renderField: (renderProps) => (_jsx(RefPickerControl, { renderProps: renderProps, targetRef: format.to, widget: refWidget, emptyLabel: format.empty, placeholder: hint.placeholder, resolveEntity: runtime.resolveEntity, resolveSource: runtime.resolveSource, useRefOptions: runtime.config.useRefOptions, viewer: viewer, matchesAudience: matchesAudience })),
        };
    }
    if (format?.as === "enum") {
        const options = Object.entries(format.labels).map(([value, label]) => ({ value, label }));
        if (widget === "combobox") {
            return {
                ...base,
                type: "combobox",
                options,
                placeholder: hint.placeholder,
            };
        }
        return {
            ...base,
            type: "select",
            options,
            placeholder: hint.placeholder,
        };
    }
    if (widget === "combobox") {
        return {
            ...base,
            type: "combobox",
            options: [],
            placeholder: hint.placeholder,
        };
    }
    if (widget === "select") {
        return {
            ...base,
            type: "select",
            options: [],
            placeholder: hint.placeholder,
        };
    }
    if (widget === "number" ||
        format?.as === "number" ||
        format?.as === "percent") {
        return { ...base, type: "number", placeholder: hint.placeholder };
    }
    if (format?.as === "email") {
        return { ...base, type: "email", placeholder: hint.placeholder };
    }
    return { ...base, type: "text", placeholder: hint.placeholder };
};
const buildFormStructure = (entity, runtime, viewer, matchesAudience, row, fixedKeys, lockAll) => {
    const formSpec = entity.ui.form;
    const rawSections = formSpec?.sections ?? [
        { fields: Object.keys(entity.ui.fields) },
    ];
    const fields = [];
    const seen = new Set();
    const sections = [];
    for (const section of rawSections) {
        const visibleNames = [];
        for (const name of section.fields) {
            const hint = formSpec?.fields?.[name] ?? entity.ui.fields[name];
            if (!hint)
                continue;
            if (!isFieldVisibleToViewer(hint, viewer, row))
                continue;
            if (!seen.has(name)) {
                seen.add(name);
                const binding = resolveFieldBinding(runtime.entry, name, hint);
                fields.push(toRecordFormField(name, hint, binding, runtime, viewer, matchesAudience, lockAll || fixedKeys.has(name)));
            }
            visibleNames.push(name);
        }
        if (visibleNames.length > 0) {
            sections.push({
                title: section.title,
                fields: visibleNames,
                collapsed: section.collapsed,
            });
        }
    }
    return { fields, sections };
};
export const GeneratedEntityForm = ({ props, runtime, }) => {
    const { entry, resolveSource, config } = runtime;
    const { entity, bindings } = entry;
    const mode = props.mode ?? "create";
    const viewer = config.useViewer();
    const matchesAudience = config.matchesAudience ?? defaultAudienceMatcher;
    const source = bindings.source ?? resolveSource(props.of);
    // Saved-ID retry guard + last-saved payload snapshot so a failing `afterSave`
    // never saves the same values twice on retry and syncs edits when `update` exists.
    const guardRef = useRef(createAfterSaveGuard());
    const savedPayloadRef = useRef(null);
    const [pendingAfterSaveRow, setPendingAfterSaveRow] = useState(null);
    const extraAfterSaveRef = useRef(null);
    const [waitingFor, setWaitingFor] = useState(undefined);
    const [extraDirty, setExtraDirty] = useState(false);
    const registerAfterSave = useCallback((fn) => {
        extraAfterSaveRef.current = fn;
    }, []);
    const fixedKeys = useMemo(() => new Set(Object.entries(props.fixed ?? {})
        .filter(([, value]) => value !== undefined)
        .map(([key]) => key)), [props.fixed]);
    const fixedKey = serializeKeyPart(props.fixed);
    const rowKey = props.row ? getEntityKey(entity, props.row) : undefined;
    const updateFn = bindings.update ?? source.mutate?.update;
    const canUpdateOnRetry = Boolean(typeof updateFn === "function" &&
        pendingAfterSaveRow &&
        viewer &&
        entity.access.update(viewer, pendingAfterSaveRow));
    const lockAllForRetry = Boolean(pendingAfterSaveRow && !canUpdateOnRetry);
    const { fields, sections } = buildFormStructure(entity, runtime, viewer, matchesAudience, props.row, fixedKeys, lockAllForRetry);
    const fieldNameSet = useMemo(() => new Set(fields.map((f) => f.name)), [fields]);
    const rawSchema = (entity.ui.form?.schema ??
        (mode === "edit"
            ? entity.schemas.update
            : entity.schemas.create));
    const schema = useMemo(() => wrapSchemaWithFixed(rawSchema, props.fixed, fieldNameSet), [rawSchema, props.fixed, fieldNameSet]);
    const entityDefaults = entity.ui.form?.defaults?.();
    const initialValues = mode === "edit" && props.row
        ? {
            ...(entity.ui.form?.toDraft
                ? entity.ui.form.toDraft(props.row)
                : props.row),
            ...props.initialValues,
            ...props.fixed,
        }
        : {
            ...entityDefaults,
            ...props.initialValues,
            ...props.fixed,
        };
    const handleSubmit = async (parsedValues) => {
        // Belt-and-suspenders permission check so submit can never bypass access rules.
        if (!viewer || !isEntityInAudience(entity, viewer, matchesAudience)) {
            throw new Error("Unauthorized");
        }
        if (mode === "create" && !entity.access.create(viewer)) {
            throw new Error("Unauthorized");
        }
        if (mode === "edit" &&
            (!props.row ||
                !isRowReadableByViewer(entity, viewer, props.row, matchesAudience) ||
                !entity.access.update(viewer, props.row))) {
            throw new Error("Unauthorized");
        }
        const mapped = entity.ui.form?.toInput
            ? entity.ui.form.toInput(parsedValues)
            : parsedValues;
        const afterSaveSteps = [];
        if (bindings.form?.afterSave) {
            const hook = bindings.form.afterSave;
            afterSaveSteps.push({
                id: "binding",
                fn: (saved) => hook(saved, { mode }),
            });
        }
        if (extraAfterSaveRef.current) {
            const extraHook = extraAfterSaveRef.current;
            afterSaveSteps.push({
                id: "extra",
                fn: (saved) => extraHook(saved),
            });
        }
        /** Saves for the first time. */
        let save;
        // Edit-style snapshot preserving explicit `undefined` keys so clearing an
        // optional field on a post-failed-`afterSave` retry is sent to `update`.
        let snapshot;
        if (mode === "create") {
            // Preserve defaults ONLY for keys not rendered on the form (and when no
            // custom `toInput` mapper owns the final key set), so cleared optional
            // fields and `when`-hidden fields are never resurrected.
            const nonFormDefaults = entityDefaults && !entity.ui.form?.toInput
                ? Object.fromEntries(Object.entries(entityDefaults).filter(([key, value]) => !fieldNameSet.has(key) && value !== undefined))
                : undefined;
            const createPayload = buildCreatePayload({
                defaults: nonFormDefaults,
                mapped,
                fixed: props.fixed,
            });
            const createFn = bindings.create ?? source.mutate.create;
            save = () => createFn(createPayload);
            snapshot = { ...nonFormDefaults, ...mapped, ...props.fixed };
        }
        else {
            const patch = props.fixed ? { ...mapped, ...props.fixed } : mapped;
            const id = props.row ? getEntityKey(entity, props.row) : "";
            save = () => updateFn(id, patch);
            snapshot = patch;
        }
        // A reset, record switch or unmount replaces the guard, so a save that was still
        // running then cannot leave its state on the next record or report it as saved.
        const guard = guardRef.current;
        const isCurrent = () => guardRef.current === guard;
        let saved;
        try {
            saved = await guard.run({
                create: async () => {
                    const first = await save();
                    if (isCurrent())
                        savedPayloadRef.current = snapshot;
                    return first;
                },
                onRetryExisting: async (existing) => {
                    const prevSnapshot = savedPayloadRef.current ?? {};
                    const patchToSend = { ...snapshot };
                    for (const prevKey of Object.keys(prevSnapshot)) {
                        if (!Object.hasOwn(patchToSend, prevKey)) {
                            patchToSend[prevKey] = undefined;
                        }
                    }
                    if (typeof updateFn === "function" &&
                        entity.access.update(viewer, existing) &&
                        !areValuesEqual(patchToSend, prevSnapshot)) {
                        const updated = await updateFn(getEntityKey(entity, existing), patchToSend);
                        if (isCurrent())
                            savedPayloadRef.current = patchToSend;
                        return updated;
                    }
                    return existing;
                },
                steps: afterSaveSteps,
            });
        }
        catch (err) {
            const savedRow = guard.getSavedRow();
            if (savedRow && isCurrent())
                setPendingAfterSaveRow(savedRow);
            throw err;
        }
        if (isCurrent()) {
            savedPayloadRef.current = null;
            setPendingAfterSaveRow(null);
            setExtraDirty(false);
            props.onSaved?.(saved);
        }
    };
    const form = useRecordForm({
        schema,
        fields,
        mode,
        initialValues,
        onSubmit: handleSubmit,
        formatError: config.formatError,
        extraDirty,
    });
    // Cleared while rendering, before the effects of `Extra` run, so what `Extra`
    // reports for the next record is kept.
    const draftKey = serializeKeyPart([
        props.of,
        mode,
        rowKey,
        fixedKey,
        form.resetCount,
    ]);
    const [lastDraftKey, setLastDraftKey] = useState(draftKey);
    if (draftKey !== lastDraftKey) {
        setLastDraftKey(draftKey);
        setPendingAfterSaveRow(null);
        setExtraDirty(false);
    }
    // A cleanup, so it also runs when the form goes away with a save still running.
    useEffect(() => () => {
        guardRef.current = createAfterSaveGuard();
        savedPayloadRef.current = null;
    }, [props.of, mode, rowKey, fixedKey, form.resetCount]);
    const Extra = bindings.form?.Extra;
    const Footer = bindings.form?.Footer;
    return (_jsx(RecordForm, { form: form, schema: schema, fields: fields, sections: sections, mode: mode, columns: props.columns ?? { sm: 1, md: 2 }, submitLabel: props.submitLabel ??
            (mode === "edit" ? "Save" : `Create ${entity.noun.singular}`), cancelLabel: props.cancelLabel, onCancel: props.onCancel, renderLayout: props.renderLayout, afterSavePending: pendingAfterSaveRow !== null, onDirtyChange: props.onDirtyChange, pinnedFooter: props.pinnedFooter, scrollEnabled: props.scrollEnabled, waitingFor: waitingFor, footerSlot: Footer ? (_jsx(Footer, { mode: mode, row: props.row, draft: form.draft, viewer: viewer })) : undefined, children: Extra ? (_jsx(Extra, { mode: mode, row: props.row, draft: form.draft, viewer: viewer, registerAfterSave: registerAfterSave, setWaitingFor: setWaitingFor, setExtraDirty: setExtraDirty, afterSavePending: pendingAfterSaveRow !== null, savedRow: pendingAfterSaveRow ?? undefined, reset: form.reset })) : null }));
};
