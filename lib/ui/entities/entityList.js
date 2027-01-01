"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Plus from "lucide-react-native/icons/plus";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useState } from "react";
import { View } from "react-native";
import { Badge } from "../components/Badge.js";
import { Button } from "../components/Button.js";
import { ConfirmDialog } from "../components/ConfirmDialog.js";
import { Dialog } from "../components/Dialog.js";
import { EmptyState } from "../components/EmptyState.js";
import { FilterBar } from "../components/FilterBar.js";
import { RecordTable } from "../components/RecordTable.js";
import { ScreenHeader } from "../components/ScreenHeader.js";
import { SegmentedControl } from "../components/SegmentedControl.js";
import { Text } from "../components/Text.js";
import { useFilterBar } from "../hooks/useFilterBar.js";
import { useTableDisplay } from "../hooks/useTableDisplay.js";
import { useControllableState } from "../platform/useControllableState.js";
import { formatQueryParams } from "../records/core/index.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { EMPTY_VALUE, buildEntitySearchText, capitalize, defaultAudienceMatcher, formatEntityValue, getEntityKey, getEntityTitle, getEnumTone, isFieldVisibleToViewer, isRowReadableByViewer, parseRelationshipCountColumn, readEntityValue, resolveColumnSortValue, resolveColumnValueType, resolveFieldMeta, resolveMobileSlot, resolveNodeRecordHref, resolveTableColumns, } from "./core/index.js";
const getCountFromBucket = (bucket, rowKey) => {
    if (!bucket)
        return undefined;
    if (bucket instanceof Map)
        return bucket.get(rowKey);
    const value = bucket[rowKey];
    return typeof value === "number" ? value : undefined;
};
const resolveColumnKind = (format, isCount, mobileSlot) => {
    if (isCount)
        return "number";
    if (format?.as === "money")
        return "money";
    if (format?.as === "date" || format?.as === "datetime")
        return "date";
    if (format?.as === "number" || format?.as === "percent")
        return "number";
    if ((format?.as === "enum" && format.tones) || mobileSlot === "status") {
        return "status";
    }
    return "text";
};
const resolveCellBinding = (entry, key, format) => {
    const direct = entry.bindings.fields?.[key];
    if (direct)
        return direct;
    if (format?.as === "custom") {
        return entry.bindings.customFormats?.[format.id];
    }
    return undefined;
};
const ListRefCell = ({ to, id, empty, useRefLabel, }) => {
    const label = useRefLabel(to, id || undefined);
    if (!id)
        return _jsx(Text, { children: empty ?? EMPTY_VALUE });
    return _jsx(Text, { children: label ?? id });
};
const buildFacets = (entry, rows, viewer) => {
    const { entity } = entry;
    const facetKeys = entity.ui.table.facets ?? [];
    const facets = [];
    for (const key of facetKeys) {
        const meta = resolveFieldMeta(entity, key);
        if (!isFieldVisibleToViewer(meta.hint, viewer))
            continue;
        const format = meta.format;
        if (format?.as === "boolean") {
            facets.push({
                kind: "toggle",
                key,
                label: meta.label,
                value: (row) => readEntityValue(entity, row, key) === true,
            });
            continue;
        }
        if (format?.as === "date" || format?.as === "datetime") {
            facets.push({
                type: "dateRange",
                key,
                label: meta.label,
                value: (row) => {
                    const raw = readEntityValue(entity, row, key);
                    if (raw instanceof Date)
                        return raw.toISOString().slice(0, 10);
                    if (typeof raw === "string" && raw.length >= 10)
                        return raw.slice(0, 10);
                    return null;
                },
            });
            continue;
        }
        if (format?.as === "enum") {
            const options = Object.entries(format.labels).map(([value, label]) => ({ value, label }));
            facets.push({
                key,
                label: meta.label,
                multiple: true,
                options,
                value: (row) => {
                    const raw = readEntityValue(entity, row, key);
                    return raw === null || raw === undefined ? "" : String(raw);
                },
            });
            continue;
        }
        // Dynamic options derived from current row values (e.g. computed `fiscalYear`).
        const unique = new Map();
        for (const row of rows) {
            const raw = readEntityValue(entity, row, key);
            if (raw === null || raw === undefined || raw === "")
                continue;
            const value = String(raw);
            if (!unique.has(value)) {
                unique.set(value, formatEntityValue(raw, format, row));
            }
        }
        const options = [...unique.entries()]
            .sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
            .map(([value, label]) => ({ value, label }));
        facets.push({
            key,
            label: meta.label,
            multiple: true,
            options,
            value: (row) => {
                const raw = readEntityValue(entity, row, key);
                return raw === null || raw === undefined ? "" : String(raw);
            },
        });
    }
    return facets;
};
const EntityListWithCounts = ({ useColumnCounts, audienceCountRels, rowsByRelKey, ...rest }) => {
    const splitPerRel = audienceCountRels.length > 1 &&
        audienceCountRels.some((rel) => Boolean(rel.visible));
    let columnCounts;
    if (splitPerRel) {
        // Fixed-length iteration over static `audienceCountRels` (Rules-of-Hooks safe):
        // each relationship receives ONLY its own allowed rows (never a blind union).
        const merged = {};
        for (const rel of audienceCountRels) {
            const relRows = rowsByRelKey.get(rel.key) ?? [];
            const active = !rel.visible || relRows.length > 0;
            const partial = useColumnCounts({
                ref: rest.props.of,
                relationships: active ? [rel] : [],
                rows: active ? relRows : [],
            });
            if (active && partial && partial[rel.key] !== undefined) {
                merged[rel.key] = partial[rel.key];
            }
        }
        columnCounts = merged;
    }
    else {
        const activeRels = audienceCountRels.filter((rel) => !rel.visible || (rowsByRelKey.get(rel.key)?.length ?? 0) > 0);
        const activeRows = activeRels.length > 0 ? (rowsByRelKey.get(activeRels[0].key) ?? []) : [];
        columnCounts = useColumnCounts({
            ref: rest.props.of,
            relationships: activeRels,
            rows: activeRows,
        });
    }
    return _jsx(EntityListContent, { ...rest, columnCounts: columnCounts });
};
const EntityListContent = ({ props, runtime, viewer, source, effectiveQuery, rowsState, visibleRows, columnSpecs, relByKey, columnCounts, }) => {
    const styles = useStyles();
    const { entry, isRefLabelAllowed, Form, config } = runtime;
    const { entity, bindings } = entry;
    // Top-level batch ref-label hook (Rules-of-Hooks safe; never invoked inside callbacks).
    const batchRefResolver = config.useRefLabels
        ? config.useRefLabels({ ref: props.of, rows: visibleRows })
        : undefined;
    const formatOptions = {
        resolveRefLabel: (ref, id) => isRefLabelAllowed(ref, viewer)
            ? batchRefResolver?.(ref, id)
            : undefined,
    };
    const getRelCount = (relKey, row) => {
        const rel = relByKey.get(relKey);
        if (!rel)
            return undefined;
        if (rel.visible && (viewer === undefined || !rel.visible(viewer, row))) {
            return undefined;
        }
        return getCountFromBucket(columnCounts?.[relKey], getEntityKey(entity, row));
    };
    const searchTextOf = (row) => buildEntitySearchText(entity, row, { ...formatOptions, viewer });
    const titleKey = entity.ui.table.mobile.title ?? columnSpecs[0]?.key;
    const columns = columnSpecs.map(({ key, defaultHidden }) => {
        const relKey = parseRelationshipCountColumn(key);
        const meta = resolveFieldMeta(entity, key);
        const mobile = resolveMobileSlot(entity.ui.table, key);
        const binding = resolveCellBinding(entry, key, meta.format);
        const isTitle = key === titleKey;
        const formatCell = (row) => {
            if (relKey) {
                const count = getRelCount(relKey, row);
                return count !== undefined ? count.toLocaleString("en") : EMPTY_VALUE;
            }
            if (meta.format?.as === "ref" &&
                !isRefLabelAllowed(meta.format.to, viewer)) {
                return meta.format.empty ?? EMPTY_VALUE;
            }
            return formatEntityValue(readEntityValue(entity, row, key), meta.format, row, formatOptions);
        };
        const CellComponent = binding?.cell;
        const MobileCellComponent = binding?.mobileCell;
        const useRefLabel = config.useRefLabel;
        const render = CellComponent
            ? (row) => (_jsx(CellComponent, { row: row, value: relKey
                    ? getRelCount(relKey, row)
                    : readEntityValue(entity, row, key), viewer: viewer }))
            : meta.format?.as === "ref" &&
                !batchRefResolver &&
                useRefLabel &&
                isRefLabelAllowed(meta.format.to, viewer)
                ? (row) => {
                    const raw = readEntityValue(entity, row, key);
                    const refId = raw === null || raw === undefined || raw === ""
                        ? ""
                        : String(raw);
                    return (_jsx(ListRefCell, { to: meta.format.as === "ref"
                            ? meta.format.to
                            : props.of, id: refId, empty: meta.format.as === "ref" ? meta.format.empty : undefined, useRefLabel: useRefLabel }));
                }
                : meta.format?.as === "enum" && meta.format.tones
                    ? (row) => {
                        const raw = readEntityValue(entity, row, key);
                        if (raw === null || raw === undefined || raw === "") {
                            return EMPTY_VALUE;
                        }
                        const label = formatEntityValue(raw, meta.format, row);
                        const tone = getEnumTone(raw, meta.format) ?? "neutral";
                        return _jsx(Badge, { tone: tone, children: label });
                    }
                    : undefined;
        const renderMobile = MobileCellComponent
            ? (row) => (_jsx(MobileCellComponent, { row: row, value: relKey
                    ? getRelCount(relKey, row)
                    : readEntityValue(entity, row, key), viewer: viewer }))
            : undefined;
        return {
            key,
            header: meta.label,
            defaultHidden,
            mobile,
            kind: resolveColumnKind(meta.format, Boolean(relKey), mobile),
            type: resolveColumnValueType(entity, key),
            value: (row) => resolveColumnSortValue(entity, row, key, getRelCount),
            format: formatCell,
            render,
            renderMobile,
            // Centralize search on the title column so visible non-column fields in `table.search` match too.
            searchable: isTitle && entity.ui.table.search.length > 0,
            searchText: isTitle ? searchTextOf : undefined,
        };
    });
    const facets = buildFacets(entry, visibleRows, viewer);
    const filterState = useFilterBar({
        facets,
        searchText: entity.ui.table.search.length > 0 ? searchTextOf : undefined,
    });
    const display = useTableDisplay({
        columns,
        storageKey: props.storageKey ?? `entity.${props.of}`,
        storage: config.storage,
    });
    const filteredRows = filterState.filterRows(visibleRows);
    const viewKeys = Object.keys(bindings.views ?? {});
    const hasViews = viewKeys.length > 0;
    const [activeView, setActiveView] = useControllableState(props.view, props.defaultView ?? "table", props.onViewChange);
    const activeCustomView = activeView !== "table" ? bindings.views?.[activeView] : undefined;
    const [createOpen, setCreateOpen] = useState(false);
    const [deleteIds, setDeleteIds] = useState(null);
    const [selectedIds, setSelectedIds] = useState([]);
    const canCreate = Boolean(viewer &&
        entity.access.create(viewer) &&
        (props.scoped?.canCreate ?? true) &&
        (entity.ui.form || props.onCreate));
    const canRemoveAny = Boolean(viewer && visibleRows.some((row) => entity.access.remove(viewer, row)));
    const handleCreate = () => {
        if (props.onCreate) {
            props.onCreate();
            return;
        }
        setCreateOpen(true);
    };
    const getRowHref = (row) => {
        const suffix = props.scoped?.via
            ? formatQueryParams({ via: props.scoped.via })
            : "";
        return resolveNodeRecordHref(entity, getEntityKey(entity, row), row, suffix);
    };
    const handleRowPress = (row) => {
        if (props.onRowPress) {
            props.onRowPress(row);
            return;
        }
        config.router.push(getRowHref(row));
    };
    const bulkActions = canRemoveAny
        ? [
            {
                id: "delete",
                label: "Delete",
                icon: Trash2,
                tone: "danger",
                onPress: (ids) => {
                    if (!viewer)
                        return;
                    const deletable = ids.filter((id) => {
                        const found = visibleRows.find((row) => getEntityKey(entity, row) === id);
                        return found ? entity.access.remove(viewer, found) : false;
                    });
                    if (deletable.length > 0)
                        setDeleteIds(deletable);
                },
            },
        ]
        : [];
    const summaryId = entity.ui.table.summary;
    const SummaryComponent = (summaryId ? bindings.summaries?.[summaryId] : undefined) ??
        bindings.summary;
    const title = props.title ?? props.scoped?.title ?? getEntityTitle(entity);
    const createLabel = `New ${entity.noun.singular}`;
    const hasSearch = entity.ui.table.search.length > 0;
    const showFilterBar = hasSearch || facets.length > 0 || !activeCustomView;
    const confirmDelete = async () => {
        if (!deleteIds || deleteIds.length === 0)
            return;
        const removeFn = bindings.remove ?? source.mutate.remove;
        await removeFn(deleteIds);
        setSelectedIds((current) => current.filter((id) => !deleteIds.includes(id)));
        setDeleteIds(null);
    };
    return (_jsxs(View, { style: styles.screen, testID: `entity-list-${props.of}`, children: [!props.hideHeader && (_jsx(ScreenHeader, { title: title, count: rowsState.loading ? undefined : visibleRows.length, breadcrumbs: props.scoped?.breadcrumbs, back: props.scoped?.back, actions: canCreate
                    ? [
                        {
                            id: "create",
                            label: createLabel,
                            icon: Plus,
                            onPress: handleCreate,
                            testID: `entity-create-${props.of}`,
                        },
                    ]
                    : [] })), _jsxs(View, { style: styles.body, children: [hasViews && (_jsx(View, { style: styles.viewSwitcher, testID: `entity-views-${props.of}`, children: _jsx(SegmentedControl, { "aria-label": "View mode", value: activeCustomView ? activeView : "table", onValueChange: setActiveView, options: [
                                { value: "table", label: "Table" },
                                ...viewKeys.map((key) => ({
                                    value: key,
                                    label: bindings.views[key].title,
                                })),
                            ] }) })), showFilterBar && (_jsx(FilterBar, { filters: filterState, searchable: hasSearch, searchPlaceholder: `Search ${entity.noun.plural}`, resultCount: filteredRows.length, actions: props.hideHeader && canCreate ? (_jsx(Button, { size: "sm", leftIcon: Plus, onPress: handleCreate, testID: `entity-create-${props.of}`, children: createLabel })) : undefined })), SummaryComponent && (_jsx(View, { testID: `entity-summary-${props.of}`, children: _jsx(SummaryComponent, { rows: filteredRows, allRows: visibleRows, viewer: viewer, query: effectiveQuery }) })), activeCustomView ? (_jsx(View, { style: styles.customView, testID: `entity-view-${activeView}`, children: _jsx(activeCustomView.Component, { query: effectiveQuery, rows: filteredRows, loading: rowsState.loading, error: rowsState.error, viewer: viewer, onSelectRow: handleRowPress, onCreate: canCreate ? handleCreate : undefined }) })) : (_jsx(RecordTable, { "aria-label": title, rows: visibleRows, columns: columns, getRowId: (row) => getEntityKey(entity, row), getRowLabel: (row) => entity.heading(row), getRowHref: getRowHref, onRowPress: handleRowPress, recordNoun: entity.noun, filterState: filterState, display: display, initialSort: entity.ui.table.sort, loading: rowsState.loading, error: rowsState.error, onRetry: rowsState.refetch, onRefresh: rowsState.refetch, selectable: canRemoveAny, selectedIds: selectedIds, onSelectedIdsChange: setSelectedIds, bulkActions: bulkActions, emptyState: entity.ui.copy?.empty ? (_jsx(EmptyState, { title: `No ${entity.noun.plural} yet`, description: entity.ui.copy.empty, action: canCreate ? (_jsx(Button, { leftIcon: Plus, onPress: handleCreate, children: createLabel })) : undefined })) : undefined }))] }), entity.ui.form && (_jsx(Dialog, { visible: createOpen, onClose: () => setCreateOpen(false), title: capitalize(`new ${entity.noun.singular}`), size: "md", children: _jsx(Form, { of: props.of, mode: "create", fixed: props.scoped?.fixed, initialValues: props.scoped?.initial, onSaved: () => setCreateOpen(false), onCancel: () => setCreateOpen(false) }) })), _jsx(ConfirmDialog, { visible: deleteIds !== null, onClose: () => setDeleteIds(null), onConfirm: confirmDelete, formatError: config.formatError, variant: "destructive", title: deleteIds && deleteIds.length > 1
                    ? `Delete ${deleteIds.length} ${entity.noun.plural}?`
                    : `Delete ${entity.noun.singular}?`, description: entity.ui.copy?.deleteWarning, confirmLabel: "Delete" })] }));
};
export const GeneratedEntityList = ({ props, runtime, }) => {
    const { entry, resolveSource, isTargetInAudience, config } = runtime;
    const { entity, bindings } = entry;
    const viewer = config.useViewer();
    const matchesAudience = config.matchesAudience ?? defaultAudienceMatcher;
    const source = bindings.source ?? resolveSource(props.of);
    // Locked parent scope (`scoped.criteria`) is always applied LAST so `query` cannot override it.
    const effectiveQuery = {
        ...(props.query ?? {}),
        ...(props.scoped?.criteria ?? {}),
    };
    const rowsState = source.useRows(effectiveQuery);
    const visibleRows = rowsState.data.filter((row) => isRowReadableByViewer(entity, viewer, row, matchesAudience));
    // Gate `<rel>.count` columns on target audience (static per entity/viewer)
    // and `relationship.visible` (per-row, without remounting the list tree).
    const relByKey = new Map();
    for (const spec of resolveTableColumns(entity.ui.table)) {
        const relKey = parseRelationshipCountColumn(spec.key);
        if (!relKey)
            continue;
        const rel = entity.relationships?.find((item) => item.key === relKey);
        if (!rel)
            continue;
        if (!isTargetInAudience(rel.to, viewer))
            continue;
        relByKey.set(relKey, rel);
    }
    const audienceCountRels = [...relByKey.values()];
    const rowsByRelKey = new Map();
    const allowedCountKeys = new Set();
    for (const rel of audienceCountRels) {
        const matchingRows = rel.visible
            ? viewer !== undefined
                ? visibleRows.filter((row) => rel.visible(viewer, row))
                : []
            : visibleRows;
        rowsByRelKey.set(rel.key, matchingRows);
        if (!rel.visible || matchingRows.length > 0) {
            allowedCountKeys.add(`${rel.key}.count`);
        }
    }
    const columnSpecs = resolveTableColumns(entity.ui.table).filter(({ key }) => {
        const relKey = parseRelationshipCountColumn(key);
        if (relKey)
            return allowedCountKeys.has(key);
        const meta = resolveFieldMeta(entity, key);
        return isFieldVisibleToViewer(meta.hint, viewer);
    });
    const columnCountsHook = bindings.useColumnCounts ?? config.useColumnCounts;
    const sharedProps = {
        props,
        runtime,
        viewer,
        source,
        effectiveQuery,
        rowsState,
        visibleRows,
        columnSpecs,
        relByKey,
    };
    if (columnCountsHook && audienceCountRels.length > 0) {
        return (_jsx(EntityListWithCounts, { ...sharedProps, useColumnCounts: columnCountsHook, audienceCountRels: audienceCountRels, rowsByRelKey: rowsByRelKey }, audienceCountRels.map((rel) => rel.key).join(",")));
    }
    return _jsx(EntityListContent, { ...sharedProps, columnCounts: undefined });
};
const useStyles = createThemedStyles(({ density, spacing }) => {
    const { space } = getDensityScale(density);
    return {
        screen: { flex: 1, minWidth: 0, gap: space(spacing.md) },
        body: { flex: 1, minWidth: 0, gap: space(spacing.md) },
        viewSwitcher: { alignSelf: "flex-start" },
        customView: { flex: 1, minWidth: 0 },
    };
});
