"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import Pencil from "lucide-react-native/icons/pencil";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useState } from "react";
import { View } from "react-native";
import { Badge } from "../components/Badge.js";
import { ConfirmDialog } from "../components/ConfirmDialog.js";
import { Dialog } from "../components/Dialog.js";
import { MarkdownView } from "../components/MarkdownView.js";
import { placeRecordActions } from "../components/recordActionModel.js";
import { RecordDetailView, } from "../components/RecordDetailView.js";
import { ResponsiveGrid } from "../components/ResponsiveGrid.js";
import { Text } from "../components/Text.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { EMPTY_VALUE, capitalize, defaultAudienceMatcher, formatEntityValue, getEntityKey, getEnumTone, isFieldVisibleToViewer, isRowReadableByViewer, readEntityValue, resolveFieldMeta, } from "./core/index.js";
const resolveDetailBinding = (entry, key, format) => {
    const direct = entry.bindings.fields?.[key];
    if (direct)
        return direct;
    if (format?.as === "custom") {
        return entry.bindings.customFormats?.[format.id];
    }
    return undefined;
};
const RefValueLink = ({ to, id, empty, RecordLink, batchLabel, useRefLabel, }) => {
    const hookLabel = useRefLabel?.(to, id || undefined);
    const resolved = batchLabel ?? hookLabel;
    if (!id)
        return _jsx(Text, { children: empty ?? EMPTY_VALUE });
    return (_jsx(RecordLink, { to: to, id: id, testID: `detail-ref-${to}-${id}`, children: resolved ?? id }));
};
const DetailBreadcrumbsBridge = ({ of, row, engine, children, }) => {
    const result = engine.useBreadcrumbs(of, row);
    return _jsx(_Fragment, { children: children(result) });
};
export const GeneratedEntityDetail = ({ props, runtime, }) => {
    const styles = useStyles();
    const { entry, resolveSource, isTargetInAudience, isRefLabelAllowed, Form, Hub, RecordLink, engine, config, } = runtime;
    const { entity, bindings } = entry;
    const viewer = config.useViewer();
    const matchesAudience = config.matchesAudience ?? defaultAudienceMatcher;
    const source = bindings.source ?? resolveSource(props.of);
    const rowState = source.useRow(props.id);
    const row = rowState.data;
    const readable = Boolean(row && isRowReadableByViewer(entity, viewer, row, matchesAudience));
    const visibleRow = readable && row ? row : null;
    const batchRefResolver = config.useRefLabels
        ? config.useRefLabels({
            ref: props.of,
            rows: visibleRow ? [visibleRow] : [],
        })
        : undefined;
    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const renderMetadataItem = (key, targetRow) => {
        const meta = resolveFieldMeta(entity, key);
        if (!isFieldVisibleToViewer(meta.hint, viewer, targetRow))
            return null;
        const raw = readEntityValue(entity, targetRow, key);
        const binding = resolveDetailBinding(entry, key, meta.format);
        if (binding?.detail) {
            const DetailCell = binding.detail;
            return {
                label: meta.label,
                name: key,
                fullWidth: meta.hint?.width === "full" || undefined,
                value: _jsx(DetailCell, { row: targetRow, value: raw, viewer: viewer }),
            };
        }
        if (meta.format?.as === "ref") {
            const targetRef = meta.format.to;
            if (!isRefLabelAllowed(targetRef, viewer)) {
                return {
                    label: meta.label,
                    name: key,
                    value: meta.format.empty ?? EMPTY_VALUE,
                };
            }
            const refId = raw === null || raw === undefined || raw === "" ? "" : String(raw);
            return {
                label: meta.label,
                name: key,
                value: refId ? (_jsx(RefValueLink, { to: targetRef, id: refId, empty: meta.format.empty, RecordLink: RecordLink, batchLabel: batchRefResolver?.(targetRef, refId), useRefLabel: config.useRefLabel })) : ((meta.format.empty ?? EMPTY_VALUE)),
            };
        }
        if (meta.format?.as === "markdown") {
            return {
                label: meta.label,
                name: key,
                format: "markdown",
                fullWidth: true,
                value: typeof raw === "string" ? raw : "",
            };
        }
        if (meta.format?.as === "enum" && meta.format.tones) {
            if (raw === null || raw === undefined || raw === "") {
                return { label: meta.label, name: key, value: EMPTY_VALUE };
            }
            const label = formatEntityValue(raw, meta.format, targetRow);
            const tone = getEnumTone(raw, meta.format) ?? "neutral";
            return {
                label: meta.label,
                name: key,
                value: _jsx(Badge, { tone: tone, children: label }),
            };
        }
        return {
            label: meta.label,
            name: key,
            fullWidth: meta.hint?.width === "full" ||
                meta.format?.as === "multiline" ||
                undefined,
            value: formatEntityValue(raw, meta.format, targetRow),
        };
    };
    const renderContent = (crumbs) => {
        const title = visibleRow ? entity.heading(visibleRow) : "";
        const detailSpec = entity.ui.detail;
        const subtitle = visibleRow && detailSpec?.subtitle
            ? (() => {
                const meta = resolveFieldMeta(entity, detailSpec.subtitle);
                if (!isFieldVisibleToViewer(meta.hint, viewer, visibleRow)) {
                    return undefined;
                }
                const raw = readEntityValue(entity, visibleRow, detailSpec.subtitle);
                const formatted = formatEntityValue(raw, meta.format, visibleRow);
                return formatted === EMPTY_VALUE ? undefined : formatted;
            })()
            : undefined;
        const badge = visibleRow && detailSpec?.badge
            ? (() => {
                const meta = resolveFieldMeta(entity, detailSpec.badge);
                if (!isFieldVisibleToViewer(meta.hint, viewer, visibleRow)) {
                    return undefined;
                }
                const raw = readEntityValue(entity, visibleRow, detailSpec.badge);
                if (raw === null || raw === undefined || raw === "") {
                    return undefined;
                }
                if (meta.format?.as === "boolean") {
                    return raw === true
                        ? { label: meta.label, tone: "accent" }
                        : undefined;
                }
                return {
                    label: formatEntityValue(raw, meta.format, visibleRow),
                    tone: getEnumTone(raw, meta.format) ?? "neutral",
                };
            })()
            : undefined;
        const rawSections = detailSpec?.sections ?? [
            { fields: Object.keys(entity.ui.fields) },
        ];
        const resolvedSections = visibleRow
            ? rawSections
                .map((section) => ({
                title: section.title,
                items: section.fields
                    .map((key) => renderMetadataItem(key, visibleRow))
                    .filter((item) => item !== null),
            }))
                .filter((section) => section.items.length > 0)
            : [];
        const firstUntitled = resolvedSections[0] && !resolvedSections[0].title
            ? resolvedSections[0].items
            : [];
        const extraSections = resolvedSections[0] && !resolvedSections[0].title
            ? resolvedSections.slice(1)
            : resolvedSections;
        const inlinePanels = visibleRow
            ? (bindings.panels ?? []).filter((panel) => (panel.placement ?? "inline") === "inline" &&
                (!panel.visible || panel.visible(visibleRow, viewer)))
            : [];
        // Only draw the Hub divider/section when at least one relationship or page panel is visible.
        const hasVisibleRelationships = Boolean(visibleRow &&
            (entity.relationships ?? []).some((rel) => {
                if (!isTargetInAudience(rel.to, viewer))
                    return false;
                if (rel.visible) {
                    return viewer !== undefined ? rel.visible(viewer, visibleRow) : false;
                }
                return true;
            }));
        const hasVisiblePagePanels = Boolean(visibleRow &&
            (bindings.panels ?? []).some((panel) => panel.placement === "page" &&
                (!panel.visible || panel.visible(visibleRow, viewer))));
        const hasHubContent = !props.hideHub && (hasVisibleRelationships || hasVisiblePagePanels);
        const canEdit = Boolean(visibleRow &&
            viewer &&
            entity.access.update(viewer, visibleRow) &&
            (entity.ui.form || props.onEdit));
        const canRemove = Boolean(visibleRow && viewer && entity.access.remove(viewer, visibleRow));
        const customActions = visibleRow
            ? (bindings.actions?.({ row: visibleRow, viewer }) ?? [])
            : [];
        const placed = placeRecordActions(customActions);
        const toDetailAction = (action) => ({
            label: action.label,
            "aria-label": action.accessibilityLabel,
            description: action.unavailable ?? action.description,
            icon: action.icon,
            destructive: action.tone === "danger",
            variant: action.tone === "primary"
                ? "primary"
                : action.tone === "danger"
                    ? "danger"
                    : undefined,
            disabled: Boolean(action.unavailable),
            testID: action.testID,
            onPress: () => void action.run(),
        });
        const primaryAction = placed.bar.find((action) => action.tone === "primary")
            ? toDetailAction(placed.bar.find((action) => action.tone === "primary"))
            : canEdit
                ? {
                    label: "Edit",
                    icon: Pencil,
                    testID: `entity-edit-${props.of}`,
                    onPress: () => {
                        if (props.onEdit && visibleRow)
                            props.onEdit(visibleRow);
                        else
                            setEditOpen(true);
                    },
                }
                : undefined;
        const secondaryActions = [
            ...placed.bar
                .filter((action) => action.tone !== "primary")
                .map(toDetailAction),
            ...placed.footer.map(toDetailAction),
            ...(placed.bar.some((action) => action.tone === "primary") && canEdit
                ? [
                    {
                        label: "Edit",
                        icon: Pencil,
                        testID: `entity-edit-${props.of}`,
                        onPress: () => {
                            if (props.onEdit && visibleRow)
                                props.onEdit(visibleRow);
                            else
                                setEditOpen(true);
                        },
                    },
                ]
                : []),
        ];
        const overflowActions = [
            ...placed.menu.map(toDetailAction),
            ...(canRemove
                ? [
                    {
                        label: "Delete",
                        icon: Trash2,
                        destructive: true,
                        testID: `entity-delete-${props.of}`,
                        onPress: () => setDeleteOpen(true),
                    },
                ]
                : []),
        ];
        const confirmDelete = async () => {
            if (!visibleRow)
                return;
            const removeFn = bindings.remove ?? source.mutate.remove;
            await removeFn([getEntityKey(entity, visibleRow)]);
            setDeleteOpen(false);
            if (props.onDeleted)
                props.onDeleted();
            else
                config.router.replace(entity.path);
        };
        const rawError = rowState.error instanceof Error
            ? rowState.error.message
            : typeof rowState.error === "string"
                ? rowState.error
                : undefined;
        // A hidden record always appears missing (never leaks errors).
        // A failed initial load with no row shows the error banner + Retry instead of "Record not found".
        const isHiddenRow = Boolean(row && !readable);
        const effectiveError = isHiddenRow ? undefined : rawError;
        const isMissing = isHiddenRow || (!rowState.loading && !visibleRow && !effectiveError);
        return (_jsxs(View, { style: styles.screen, testID: `entity-detail-${props.of}`, children: [_jsxs(RecordDetailView, { title: title, subtitle: subtitle, badge: badge, breadcrumbs: crumbs?.crumbs, primaryAction: primaryAction, secondaryActions: secondaryActions, overflowActions: overflowActions, onBack: props.onBack, onClose: props.onClose, metadata: firstUntitled, schema: entity.schemas.row, loading: rowState.loading && !visibleRow, missing: isMissing, error: effectiveError, onRetry: rowState.refetch, children: [extraSections.map((section, index) => (_jsxs(View, { style: styles.section, testID: `detail-section-${index}`, children: [section.title && (_jsx(Text, { variant: "label", style: styles.sectionTitle, children: section.title })), _jsx(ResponsiveGrid, { columns: { sm: 2, md: 3, lg: 4 }, measure: "container", children: section.items.map((item) => (_jsxs(View, { style: styles.fact, children: [_jsx(Text, { variant: "caption", tone: "subtle", children: item.label }), item.format === "markdown" &&
                                                typeof item.value === "string" ? (item.value.trim() !== "" ? (_jsx(MarkdownView, { value: item.value })) : (_jsx(Text, { children: EMPTY_VALUE }))) : typeof item.value === "string" ||
                                                typeof item.value === "number" ? (_jsx(Text, { children: item.value })) : (item.value)] }, item.label))) })] }, `${section.title ?? "section"}-${index}`))), visibleRow &&
                            inlinePanels.map((panel) => {
                                const PanelComponent = panel.Component;
                                return (_jsxs(View, { style: styles.section, testID: `detail-panel-${panel.key}`, children: [_jsx(Text, { variant: "label", style: styles.sectionTitle, children: panel.title }), _jsx(PanelComponent, { row: visibleRow, viewer: viewer })] }, panel.key));
                            }), hasHubContent && visibleRow && (_jsx(View, { style: styles.section, testID: `detail-hub-${props.of}`, children: _jsx(Hub, { from: props.of, row: { ...visibleRow, id: getEntityKey(entity, visibleRow) } }) }))] }), entity.ui.form && visibleRow && (_jsx(Dialog, { visible: editOpen, onClose: () => setEditOpen(false), title: capitalize(`edit ${entity.noun.singular}`), size: "md", children: _jsx(Form, { of: props.of, mode: "edit", row: visibleRow, onSaved: () => setEditOpen(false), onCancel: () => setEditOpen(false) }) })), _jsx(ConfirmDialog, { visible: deleteOpen, onClose: () => setDeleteOpen(false), onConfirm: confirmDelete, formatError: config.formatError, variant: "destructive", title: `Delete ${entity.noun.singular}?`, description: entity.ui.copy?.deleteWarning, confirmLabel: "Delete" })] }));
    };
    if (props.hideBreadcrumbs)
        return renderContent(undefined);
    return (_jsx(DetailBreadcrumbsBridge, { of: props.of, row: visibleRow
            ? { ...visibleRow, id: getEntityKey(entity, visibleRow) }
            : undefined, engine: engine, children: (crumbs) => renderContent(crumbs) }));
};
const useStyles = createThemedStyles(({ borders, colors, density, spacing }) => {
    const { space } = getDensityScale(density);
    return {
        screen: { flex: 1, minWidth: 0 },
        section: {
            borderTopColor: colors.border,
            borderTopWidth: borders.width,
            gap: space(spacing.md),
            paddingTop: space(spacing.lg),
        },
        sectionTitle: { color: colors.text, fontWeight: "600" },
        fact: { gap: spacing.xxs },
    };
});
