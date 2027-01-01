"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { QueryClientContext, useQueryClient } from "@tanstack/react-query";
import { useContext, useEffect } from "react";
import { Pressable, View } from "react-native";
import { EmptyState } from "../components/EmptyState.js";
import { getLinkProps } from "../components/linkProps.js";
import { RecordDetailView } from "../components/RecordDetailView.js";
import { ScreenHeader } from "../components/ScreenHeader.js";
import { Skeleton } from "../components/Skeleton.js";
import { Text } from "../components/Text.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { createRecordEngine, formatQueryParams, relationshipCriteria, } from "../records/index.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { normalizeEntityEntry } from "./bindEntityUi.js";
import { defaultAudienceMatcher, deriveNavigationItems, getEntityKey, getEntityTitle, isEntityInAudience, isNodeInAudience, isRowReadableByViewer, resolveNodeRecordHref, serializeKeyPart, } from "./core/index.js";
import { GeneratedEntityDetail } from "./entityDetail.js";
import { GeneratedEntityForm } from "./entityForm.js";
import { GeneratedEntityList } from "./entityList.js";
const isBoundNode = (entry) => typeof entry === "object" && entry !== null && "node" in entry;
const unwrapNode = (entry) => isBoundNode(entry) ? entry : { node: entry };
const resolveIcon = (icon, icons) => {
    if (!icon)
        return undefined;
    if (typeof icon === "string")
        return icons?.[icon];
    return icon;
};
const buildWhereForRelationship = (filter, parentKey) => ({
    [filter]: filter.endsWith("Ids") ? [parentKey] : parentKey,
});
/**
 * Generates typed `List`, `Detail`, `Form`, `Hub`, `RelatedPage`, `RecordLink`,
 * `menu`, `commands`, and the underlying `phouse-ui/records` `engine` from
 * registered entity definitions, UI bindings, and plain navigation nodes.
 */
export const createEntityUi = (config) => {
    const matchesAudience = config.matchesAudience ?? defaultAudienceMatcher;
    const entityMap = new Map();
    for (const [ref, entry] of Object.entries(config.entities)) {
        if (!entry)
            continue;
        entityMap.set(ref, normalizeEntityEntry(entry));
    }
    const nodeMap = new Map();
    for (const [ref, entry] of Object.entries(config.nodes ?? {})) {
        if (!entry)
            continue;
        nodeMap.set(ref, unwrapNode(entry));
    }
    const resolveEntity = (ref) => entityMap.get(ref);
    const resolveSource = (ref) => {
        const entry = entityMap.get(ref);
        return entry?.bindings.source ?? config.source(ref);
    };
    const isTargetInAudience = (ref, viewer) => {
        const targetEntity = entityMap.get(ref);
        if (targetEntity) {
            return isEntityInAudience(targetEntity.entity, viewer, matchesAudience);
        }
        const targetNode = nodeMap.get(ref);
        if (targetNode) {
            return isNodeInAudience(targetNode.node, viewer, matchesAudience);
        }
        return false;
    };
    /**
     * Audience gate for `{ as: "ref", to }` display labels: strictly enforces
     * audience for every registered entity or node, while allowing unregistered
     * refs in partial-registry setups to fall through to app-supplied label hooks.
     */
    const isRefLabelAllowed = (ref, viewer) => {
        if (!entityMap.has(ref) && !nodeMap.has(ref))
            return true;
        return isTargetInAudience(ref, viewer);
    };
    // Live bridge caches so minimal EntitySources (only `useRow`/`useCount`, without
    // `getRow`/`getCount` or custom `recordQuery`/`countQuery`) work seamlessly with `records`.
    const liveRowCache = new Map();
    const liveCountCache = new Map();
    // Forward declarations so `List`, `Detail`, `Form`, `Hub`, `RelatedPage`, and `engine` connect cleanly.
    const Form = (props) => {
        const entry = entityMap.get(props.of);
        const viewer = config.useViewer();
        if (!entry)
            return null;
        const mode = props.mode ?? "create";
        const allowed = Boolean(viewer &&
            isEntityInAudience(entry.entity, viewer, matchesAudience) &&
            (mode === "create"
                ? entry.entity.access.create(viewer)
                : !props.row ||
                    (isRowReadableByViewer(entry.entity, viewer, props.row, matchesAudience) &&
                        entry.entity.access.update(viewer, props.row))));
        if (!allowed) {
            return (_jsx(View, { testID: `entity-form-denied-${props.of}`, children: _jsx(EmptyState, { title: "Access denied", description: "You do not have permission to edit this record." }) }));
        }
        const rowKey = props.row ? getEntityKey(entry.entity, props.row) : "";
        const instanceKey = `${props.of}::${mode}::${rowKey}::${serializeKeyPart(props.fixed)}`;
        if (entry.bindings.Form) {
            const CustomForm = entry.bindings.Form;
            return _jsx(CustomForm, { ...props }, instanceKey);
        }
        return (_jsx(GeneratedEntityForm, { props: props, runtime: { entry, resolveEntity, resolveSource, config } }, instanceKey));
    };
    const List = (props) => {
        const entry = entityMap.get(props.of);
        const viewer = config.useViewer();
        if (!entry)
            return null;
        // Audience gate BEFORE mounting inner list so unauthorized viewers trigger zero row queries.
        if (!isEntityInAudience(entry.entity, viewer, matchesAudience)) {
            return (_jsx(View, { testID: `entity-list-denied-${props.of}`, children: _jsx(EmptyState, { title: "Not found", description: "This page could not be found or you do not have access to it." }) }));
        }
        const effectiveScope = {
            ...(props.query ?? {}),
            ...(props.scoped?.criteria ?? {}),
        };
        const instanceKey = `${props.of}::${serializeKeyPart(effectiveScope)}`;
        if (entry.bindings.List) {
            const CustomList = entry.bindings.List;
            return _jsx(CustomList, { ...props }, instanceKey);
        }
        return (_jsx(GeneratedEntityList, { props: props, runtime: {
                entry,
                resolveSource,
                isTargetInAudience,
                isRefLabelAllowed,
                Form,
                config,
            } }, instanceKey));
    };
    // Build `RecordNode` map for `phouse-ui/records` across BOTH entities and level (d) nodes.
    const recordNodes = {};
    for (const [ref, entry] of entityMap.entries()) {
        const { entity, bindings } = entry;
        const related = (entity.relationships ?? []).map((rel) => ({
            key: rel.key,
            title: rel.title,
            to: rel.to,
            group: rel.group,
            count: rel.count,
            where: (row) => buildWhereForRelationship(rel.filter, getEntityKey(entity, row)),
            fixed: (row) => ({ [rel.foreignKey]: getEntityKey(entity, row) }),
            visible: (row, viewer) => {
                if (!isTargetInAudience(rel.to, viewer))
                    return false;
                if (rel.visible) {
                    return viewer !== undefined ? rel.visible(viewer, row) : false;
                }
                return true;
            },
            canCreate: rel.canCreate
                ? (row, viewer) => viewer !== undefined ? rel.canCreate(viewer, row) : false
                : undefined,
            View: bindings.relationshipViews?.[rel.key],
        }));
        const panels = (bindings.panels ?? []).map((panel) => ({
            key: panel.key,
            title: panel.title,
            group: panel.group,
            icon: resolveIcon(panel.icon, config.icons),
            placement: panel.placement ?? "inline",
            visible: panel.visible
                ? (row, viewer) => panel.visible(row, viewer)
                : undefined,
            Component: ({ row, viewer }) => (_jsx(panel.Component, { row: row, viewer: viewer })),
        }));
        recordNodes[ref] = {
            ref,
            title: getEntityTitle(entity),
            path: entity.path,
            icon: resolveIcon(entity.icon, config.icons),
            heading: (row) => entity.heading(row),
            visible: (row, viewer) => isRowReadableByViewer(entity, viewer, row, matchesAudience),
            parent: bindings.parent
                ? (row) => {
                    const p = bindings.parent(row);
                    return p ? { ref: p.ref, id: p.id, rel: p.rel } : undefined;
                }
                : undefined,
            defaultCriteria: bindings.defaultCriteria,
            inScope: bindings.inScope,
            related,
            panels,
        };
    }
    for (const [ref, boundNode] of nodeMap.entries()) {
        if (recordNodes[ref])
            continue;
        const { node } = boundNode;
        recordNodes[ref] = {
            ref,
            title: node.title,
            path: node.path,
            icon: resolveIcon(node.icon, config.icons),
            heading: (row) => (node.record ? node.record.heading(row) : node.title),
            visible: (_row, viewer) => isNodeInAudience(node, viewer, matchesAudience),
            defaultCriteria: boundNode.defaultCriteria,
            inScope: boundNode.inScope,
        };
    }
    const recordQuery = (ref, id) => {
        if (config.recordQuery)
            return config.recordQuery(ref, id);
        const entry = entityMap.get(ref);
        const source = entry ? resolveSource(ref) : undefined;
        if (source?.getRow) {
            const read = source.getRow;
            return {
                queryKey: ["phouse-entities", "record", ref, id],
                queryFn: async () => {
                    const found = await read(id);
                    if (!found)
                        return null;
                    return {
                        ...found,
                        id: entry ? getEntityKey(entry.entity, found) : id,
                    };
                },
            };
        }
        const cacheKey = `${ref}::${id}`;
        if (liveRowCache.has(cacheKey)) {
            const cached = liveRowCache.get(cacheKey) ?? null;
            return {
                queryKey: ["phouse-entities", "record", ref, id],
                queryFn: async () => liveRowCache.get(cacheKey) ?? null,
                initialData: cached,
            };
        }
        // Plain nodes without `recordQuery` resolve cleanly to `null` instead of hanging pending.
        return {
            queryKey: ["phouse-entities", "record", ref, id],
            queryFn: async () => null,
        };
    };
    const countQuery = (ref, criteria) => {
        if (config.countQuery)
            return config.countQuery(ref, criteria);
        const entry = entityMap.get(ref);
        const source = entry ? resolveSource(ref) : undefined;
        if (source?.getCount) {
            const read = source.getCount;
            return {
                queryKey: ["phouse-entities", "count", ref, criteria],
                queryFn: async () => await read(criteria),
            };
        }
        const cacheKey = `${ref}::${serializeKeyPart(criteria)}`;
        if (liveCountCache.has(cacheKey)) {
            const cached = liveCountCache.get(cacheKey);
            return {
                queryKey: ["phouse-entities", "count", ref, criteria],
                queryFn: async () => liveCountCache.get(cacheKey) ?? cached,
                initialData: cached,
            };
        }
        return {
            queryKey: ["phouse-entities", "count", ref, criteria],
            queryFn: async () => 0,
            enabled: false,
        };
    };
    const ScopedEntityList = ({ ref_, ...scoped }) => {
        if (entityMap.has(ref_)) {
            return _jsx(List, { of: ref_, scoped: scoped });
        }
        const boundNode = nodeMap.get(ref_);
        if (boundNode?.List) {
            const NodeList = boundNode.List;
            return _jsx(NodeList, { ref_: ref_, ...scoped });
        }
        return (_jsx(EmptyState, { title: scoped.title, description: "No list view is registered for this item." }));
    };
    const adapter = {
        useViewer: config.useViewer,
        nodes: recordNodes,
        recordQuery,
        countQuery,
        useLookup: config.useLookup ??
            (() => ({ lookup: (() => undefined), pending: false })),
        router: config.router,
        isValidId: config.isValidId ?? ((_ref, id) => id.trim().length > 0),
        scopedParamKeys: config.scopedParamKeys,
        trimTrail: config.trimTrail,
        List: ScopedEntityList,
    };
    const engine = createRecordEngine(adapter);
    // Syncs a minimal source's `useCount(criteria)` into React Query for `Hub`.
    const MinimalCountBridge = ({ targetRef, criteria, }) => {
        const queryClient = useQueryClient();
        const countState = resolveSource(targetRef).useCount(criteria);
        const cacheKey = `${targetRef}::${serializeKeyPart(criteria)}`;
        const hasCount = !countState.loading && typeof countState.data === "number";
        if (hasCount) {
            liveCountCache.set(cacheKey, countState.data);
        }
        useEffect(() => {
            if (!hasCount)
                return;
            liveCountCache.set(cacheKey, countState.data);
            queryClient.setQueryData(["phouse-entities", "count", targetRef, criteria], countState.data);
        }, [queryClient, targetRef, cacheKey, hasCount, countState.data]);
        return null;
    };
    const Hub = (props) => {
        const viewer = config.useViewer();
        const entry = entityMap.get(props.from);
        if (!entry)
            return _jsx(engine.RelationshipList, { ...props });
        if (!isRowReadableByViewer(entry.entity, viewer, props.row, matchesAudience)) {
            return null;
        }
        const minimalBridges = [];
        if (!config.countQuery) {
            const parentKey = getEntityKey(entry.entity, props.row);
            for (const rel of entry.entity.relationships ?? []) {
                if (rel.count === false)
                    continue;
                const targetRef = rel.to;
                if (!entityMap.has(targetRef))
                    continue;
                if (!isTargetInAudience(targetRef, viewer))
                    continue;
                if (rel.visible &&
                    (viewer === undefined || !rel.visible(viewer, props.row))) {
                    continue;
                }
                const targetSource = resolveSource(targetRef);
                if (targetSource.getCount)
                    continue;
                const childNode = recordNodes[targetRef];
                const where = buildWhereForRelationship(rel.filter, parentKey);
                const criteria = relationshipCriteria(childNode, where);
                minimalBridges.push({ key: rel.key, targetRef, criteria });
            }
        }
        return (_jsxs(_Fragment, { children: [minimalBridges.map((bridge) => (_jsx(MinimalCountBridge, { targetRef: bridge.targetRef, criteria: bridge.criteria }, bridge.key))), _jsx(engine.RelationshipList, { ...props })] }));
    };
    // Bridges a minimal source's `useRow(id)` into React Query so `RelatedPage` never hangs.
    const MinimalSourceRelatedPage = ({ from, id, rel, entry, }) => {
        const styles = useBridgeStyles();
        const queryClient = useQueryClient();
        const rowState = resolveSource(from).useRow(id);
        const cacheKey = `${from}::${id}`;
        const normalized = rowState.data
            ? { ...rowState.data, id: getEntityKey(entry.entity, rowState.data) }
            : null;
        // Cache whenever `data` exists (including during refresh while `loading` is true)
        // or once initial load settles, so `RelatedPage` never flashes "Not found" on refresh.
        const hasReadyRow = normalized !== null || !rowState.loading;
        if (hasReadyRow) {
            liveRowCache.set(cacheKey, normalized);
        }
        useEffect(() => {
            if (!hasReadyRow)
                return;
            liveRowCache.set(cacheKey, normalized);
            queryClient.setQueryData(["phouse-entities", "record", from, id], normalized);
        }, [queryClient, from, id, cacheKey, hasReadyRow, normalized]);
        if (rowState.loading && !rowState.data) {
            return (_jsxs(View, { style: styles.screen, testID: "relationship-page-loading", children: [_jsx(ScreenHeader, { title: getEntityTitle(entry.entity) }), _jsxs(View, { style: styles.stateBody, children: [_jsx(Skeleton, { variant: "text", lines: 2, "aria-label": "Loading" }), _jsx(Skeleton, { variant: "card", lines: 3 })] })] }));
        }
        return _jsx(engine.RelationshipPage, { from: from, id: id, rel: rel });
    };
    const RelatedPage = (props) => {
        const styles = useBridgeStyles();
        const viewer = config.useViewer();
        const entry = entityMap.get(props.from);
        if (entry && !isEntityInAudience(entry.entity, viewer, matchesAudience)) {
            return (_jsxs(View, { style: styles.screen, testID: "relationship-page-not-found", children: [_jsx(ScreenHeader, { title: "Not found" }), _jsx(View, { style: styles.stateBody, children: _jsx(EmptyState, { title: "Not found", description: "This page could not be found or you do not have access to it." }) })] }));
        }
        if (entry && !config.recordQuery && !resolveSource(props.from).getRow) {
            return (_jsx(MinimalSourceRelatedPage, { ...props, entry: entry }, `${props.from}::${props.id}::${props.rel}`));
        }
        return _jsx(engine.RelationshipPage, { ...props });
    };
    // Custom-path-aware RecordLink sharing `resolveNodeRecordHref` with `List` rows.
    const CustomHrefRecordLink = ({ href, children, "aria-label": ariaLabel, style, textStyle, testID, }) => {
        const styles = useLinkStyles();
        const { touch } = useResponsive();
        const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
        const focusRing = useFocusRing(focusVisible);
        const link = getLinkProps({
            href,
            onPress: () => config.router.push(href),
        });
        const isTextChild = typeof children === "string" || typeof children === "number";
        const resolvedLabel = ariaLabel ?? (isTextChild ? String(children) : undefined);
        const content = isTextChild ? (_jsx(Text, { tone: "accent", style: [(hovered || pressed) && styles.underlined, textStyle], children: children })) : (children);
        if (!link) {
            return (_jsx(View, { style: style, testID: testID, children: content }));
        }
        return (_jsx(Pressable, { ...interactionProps, ...link, "aria-label": resolvedLabel, testID: testID, style: [styles.link, touch && styles.linkTouch, focusRing, style], children: content }));
    };
    const RecordLink = ({ row, ...props }) => {
        const viewer = config.useViewer();
        const queryClient = useContext(QueryClientContext);
        const targetNode = entityMap.get(props.to)?.entity ?? nodeMap.get(props.to)?.node;
        const targetInAudience = isTargetInAudience(props.to, viewer);
        const { lookup } = config.useLookup
            ? config.useLookup([])
            : { lookup: undefined };
        let resolvedRow;
        if (targetInAudience && targetNode?.record?.path) {
            resolvedRow = row;
            if (!resolvedRow && lookup) {
                resolvedRow = lookup(props.to, props.id);
            }
            if (!resolvedRow && queryClient) {
                const customCached = config.recordQuery
                    ? queryClient.getQueryData(config.recordQuery(props.to, props.id).queryKey)
                    : undefined;
                const builtInCached = customCached ??
                    queryClient.getQueryData([
                        "phouse-entities",
                        "record",
                        props.to,
                        props.id,
                    ]);
                if (builtInCached)
                    resolvedRow = builtInCached;
            }
        }
        if (targetInAudience && targetNode?.record?.path && resolvedRow) {
            const query = props.via ? formatQueryParams({ via: props.via }) : "";
            const href = resolveNodeRecordHref(targetNode, props.id, resolvedRow, query);
            return (_jsx(CustomHrefRecordLink, { href: href, "aria-label": props["aria-label"], style: props.style, textStyle: props.textStyle, testID: props.testID, children: props.children }));
        }
        return _jsx(engine.RecordLink, { ...props });
    };
    const Detail = (props) => {
        const entry = entityMap.get(props.of);
        const viewer = config.useViewer();
        if (!entry)
            return null;
        // Audience gate BEFORE mounting inner detail so unauthorized viewers trigger zero row queries.
        if (!isEntityInAudience(entry.entity, viewer, matchesAudience)) {
            return (_jsx(View, { testID: `entity-detail-${props.of}`, children: _jsx(RecordDetailView, { title: "", missing: true }) }));
        }
        const instanceKey = `${props.of}::${props.id}`;
        if (entry.bindings.Detail) {
            const CustomDetail = entry.bindings.Detail;
            return _jsx(CustomDetail, { ...props }, instanceKey);
        }
        return (_jsx(GeneratedEntityDetail, { props: props, runtime: {
                entry,
                resolveSource,
                isTargetInAudience,
                isRefLabelAllowed,
                Form,
                Hub,
                RecordLink,
                engine,
                config,
            } }, instanceKey));
    };
    const allEntities = [
        ...entityMap.values(),
    ].map((item) => item.entity);
    const allNodes = [...nodeMap.values()].map((item) => item.node);
    const menu = (viewer) => deriveNavigationItems({
        entities: allEntities,
        nodes: allNodes,
        viewer,
        matchesAudience,
    }).map((item) => ({
        id: item.ref,
        label: item.title,
        icon: resolveIcon(item.icon, config.icons),
        href: item.path,
        onSelect: () => config.router.push(item.path),
    }));
    const commands = (viewer) => deriveNavigationItems({
        entities: allEntities,
        nodes: allNodes,
        viewer,
        matchesAudience,
    }).map((item) => ({
        id: `nav:${item.ref}`,
        label: item.title,
        icon: resolveIcon(item.icon, config.icons),
        keywords: item.keywords,
        onSelect: () => config.router.push(item.path),
    }));
    return {
        List,
        Detail,
        Form,
        Hub,
        RelatedPage,
        RecordLink,
        menu,
        commands,
        engine,
    };
};
const useBridgeStyles = createThemedStyles(({ density, spacing }) => {
    const { space } = getDensityScale(density);
    return {
        screen: { flex: 1, minWidth: 0 },
        stateBody: { flex: 1, gap: space(spacing.lg), padding: space(spacing.xl) },
    };
});
const useLinkStyles = createThemedStyles(({ radii }) => ({
    link: { alignSelf: "flex-start", borderRadius: radii.sm, maxWidth: "100%" },
    linkTouch: { marginVertical: -12, paddingVertical: 12 },
    underlined: { textDecorationLine: "underline" },
}));
