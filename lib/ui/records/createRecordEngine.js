"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { hashKey, useQueries, useQuery } from "@tanstack/react-query";
import BarChart3 from "lucide-react-native/icons/bar-chart-3";
import FileSearch from "lucide-react-native/icons/file-search";
import List from "lucide-react-native/icons/list";
import { Pressable, View, useWindowDimensions } from "react-native";
import { Button } from "../components/Button.js";
import { EmptyState } from "../components/EmptyState.js";
import { getLinkProps } from "../components/linkProps.js";
import { ResponsiveGrid } from "../components/ResponsiveGrid.js";
import { ScreenHeader } from "../components/ScreenHeader.js";
import { SettingsGroup } from "../components/SettingsGroup.js";
import { SettingsRow } from "../components/SettingsRow.js";
import { Skeleton } from "../components/Skeleton.js";
import { Text } from "../components/Text.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { createThemedStyles } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { breakpoints } from "../tokens/scales.js";
import { MAX_BREADCRUMB_PARENTS, buildBreadcrumbs, fitBreadcrumbs, formatQueryParams, formatVia, groupPanels, groupRelationships, parseVia, recordHref, relationshipCriteria, relationshipHref, relationshipScope, relationshipSlug, stripScopedParams, visiblePanels, visibleRelationships, } from "./core/index.js";
const disabledRecordQuery = (tag) => ({
    queryKey: ["__phouse_records_disabled__", tag],
    queryFn: async () => null,
    enabled: false,
});
/**
 * Creates a typed set of record-navigation components and hooks backed by an app adapter.
 * Keeps viewer, ref names, lookup helpers, queries, and routing cleanly owned by the app.
 */
export const createRecordEngine = (adapter) => {
    const nodeOf = (ref) => adapter.nodes[ref];
    const refOfPath = (path) => Object.keys(adapter.nodes).find((ref) => adapter.nodes[ref]?.path === path);
    const navigateUp = (href) => {
        if (adapter.router.navigateUp)
            adapter.router.navigateUp(href);
        else
            adapter.router.push(href);
    };
    const useParentRow = (link) => {
        const valid = Boolean(link && adapter.isValidId(link.ref, link.id));
        const options = link && valid
            ? adapter.recordQuery(link.ref, link.id)
            : disabledRecordQuery(link ? `${link.ref}:${link.id}` : "none");
        const query = useQuery({
            ...options,
            enabled: valid ? options.enabled : false,
        });
        if (!link)
            return undefined;
        if (!valid)
            return null;
        // Preserve stale loaded data during a failed background refetch.
        if (query.data !== undefined)
            return query.data;
        if (query.isPending)
            return undefined;
        if (query.isError)
            return null;
        return null;
    };
    const useCountMap = (node, row, viewer, lookup) => {
        const scopes = row && node
            ? visibleRelationships(node, row, viewer, nodeOf, lookup)
            : [];
        const counted = scopes.filter(({ spec }) => spec.count !== false);
        // Deduplicate identical query keys (order-independently) so React Query never receives duplicate observers.
        const uniqueByKey = new Map();
        for (const { spec, child, where } of counted) {
            const options = adapter.countQuery(child.ref, relationshipCriteria(child, where));
            const dedupeKey = hashKey(options.queryKey);
            const existing = uniqueByKey.get(dedupeKey);
            if (existing)
                existing.keys.push(spec.key);
            else
                uniqueByKey.set(dedupeKey, { options, keys: [spec.key] });
        }
        const unique = [...uniqueByKey.values()];
        return useQueries({
            queries: unique.map(({ options }) => options),
            combine: (results) => {
                const counts = new Map();
                results.forEach(({ data }, index) => {
                    // Keeps cached stale counts on failed background refresh; hides missing/failed initial counts.
                    if (typeof data !== "number")
                        return;
                    for (const key of unique[index]?.keys ?? []) {
                        counts.set(key, data);
                    }
                });
                return counts;
            },
        });
    };
    const useRelationshipCounts = (ref, row) => {
        const viewer = adapter.useViewer();
        const node = nodeOf(ref);
        const parentVisible = Boolean(row && node && (!node.visible || node.visible(row, viewer)));
        const { lookup } = adapter.useLookup(parentVisible && row ? [row] : []);
        return useCountMap(parentVisible ? node : undefined, parentVisible ? row : undefined, viewer, lookup);
    };
    const useBreadcrumbs = (ref, row, { includeSelf = false } = {}) => {
        const viewer = adapter.useViewer();
        const { width } = useWindowDimensions();
        const params = adapter.router.useParams();
        // Child pages (`includeSelf: true`) hold child list filters, not parent list filters.
        const query = includeSelf
            ? ""
            : formatQueryParams(stripScopedParams(params, adapter.scopedParamKeys));
        const node = nodeOf(ref);
        const via = includeSelf
            ? undefined
            : parseVia(params.via, {
                refOfPath,
                isValidId: adapter.isValidId,
            });
        const viaRow = useParentRow(via);
        const rowVisible = Boolean(row && node && (!node.visible || node.visible(row, viewer)));
        const viaNode = via ? nodeOf(via.ref) : undefined;
        const viaVisible = Boolean(viaRow &&
            viaNode &&
            (!viaNode.visible || viaNode.visible(viaRow, viewer)));
        const lookupRows = [];
        if (rowVisible && row)
            lookupRows.push(row);
        if (viaVisible && viaRow)
            lookupRows.push(viaRow);
        const { lookup, pending: lookupPending } = adapter.useLookup(lookupRows);
        const keyOf = (r, id) => `${r}:${id}`;
        const loaded = new Map();
        if (via) {
            loaded.set(keyOf(via.ref, via.id), viaVisible && lookupPending ? undefined : viaRow);
        }
        const build = () => {
            if (!node)
                return { crumbs: [], missing: undefined };
            return buildBreadcrumbs({
                node,
                row,
                includeSelf,
                via,
                query,
                viewer,
                lookup,
                nodeOf,
                find: (r, id) => loaded.get(keyOf(r, id)),
                trimTrail: adapter.trimTrail,
            });
        };
        let trail = build();
        for (let level = 0; level < MAX_BREADCRUMB_PARENTS; level++) {
            const link = trail.missing;
            const found = useParentRow(link);
            if (link &&
                found !== undefined &&
                !loaded.has(keyOf(link.ref, link.id))) {
                loaded.set(keyOf(link.ref, link.id), found);
                trail = build();
            }
        }
        const fallbackParent = node
            ? { label: node.title, href: `${node.path}${query}` }
            : { label: "Back", href: "/" };
        const last = trail.crumbs[trail.crumbs.length - 1];
        const parent = last && last.href
            ? { label: last.label, href: last.href }
            : fallbackParent;
        const room = Math.max(width - (width >= breakpoints.wide ? 320 : 32), 160);
        const crumbs = fitBreadcrumbs(trail.crumbs, room).map(({ label, href }) => ({
            label,
            href,
            onPress: href ? () => navigateUp(href) : undefined,
        }));
        return { crumbs, parent };
    };
    const RelationshipList = ({ from, row }) => {
        const viewer = adapter.useViewer();
        const node = nodeOf(from);
        const parentVisible = Boolean(node && (!node.visible || node.visible(row, viewer)));
        const { lookup } = adapter.useLookup(parentVisible ? [row] : []);
        const counts = useCountMap(parentVisible ? node : undefined, parentVisible ? row : undefined, viewer, lookup);
        if (!node || !parentVisible)
            return null;
        const scopes = visibleRelationships(node, row, viewer, nodeOf, lookup);
        const panels = visiblePanels(node, "page", row, viewer, lookup);
        const groups = groupRelationships(scopes);
        const panelGroups = groupPanels(panels);
        const sections = groups.length + panelGroups.length;
        if (sections === 0)
            return null;
        return (_jsxs(ResponsiveGrid, { columns: { sm: 1, lg: Math.min(sections, 2) }, measure: "container", children: [groups.map((group) => (_jsx(SettingsGroup, { title: group.title, children: group.scopes.map((scope) => {
                        const href = relationshipHref(node, row.id, scope.slug);
                        const count = counts.get(scope.spec.key);
                        return (_jsx(SettingsRow, { icon: scope.spec.icon ?? scope.child.icon ?? List, label: scope.spec.title, value: count !== undefined ? count.toLocaleString() : undefined, href: href, onPress: () => adapter.router.push(href) }, scope.spec.key));
                    }) }, group.title))), panelGroups.map((group) => (_jsx(SettingsGroup, { title: group.title, children: group.panels.map((panel) => {
                        const href = relationshipHref(node, row.id, panel.key);
                        return (_jsx(SettingsRow, { icon: panel.icon ?? BarChart3, label: panel.title, href: href, onPress: () => adapter.router.push(href) }, panel.key));
                    }) }, group.title)))] }));
    };
    const RelationshipPage = ({ from, id, rel }) => {
        const styles = usePageStyles();
        const viewer = adapter.useViewer();
        const node = nodeOf(from);
        const validId = Boolean(node) && adapter.isValidId(from, id);
        const queryOptions = node && validId
            ? adapter.recordQuery(from, id)
            : disabledRecordQuery(`${from}:${id}`);
        const record = useQuery({
            ...queryOptions,
            enabled: validId ? queryOptions.enabled : false,
        });
        // Preserve stale loaded data if a background refetch fails; treat errors as not-found only when no data exists.
        const row = validId ? (record.data ?? null) : null;
        // Evaluate parent visibility before `useLookup` so hidden parents never trigger lookup queries.
        const parentVisible = Boolean(row && node && (!node.visible || node.visible(row, viewer)));
        const { lookup, pending: lookupPending } = adapter.useLookup(parentVisible && row ? [row] : []);
        const scope = parentVisible && row && node
            ? relationshipScope(node, rel, row, viewer, nodeOf, lookup)
            : undefined;
        const panel = parentVisible && row && node
            ? visiblePanels(node, "page", row, viewer, lookup).find((item) => relationshipSlug(item.key) === rel)
            : undefined;
        // Only pass the parent row to breadcrumbs when visible and authorized so hidden
        // parents/relationships never leak their heading or existence.
        const { crumbs, parent } = useBreadcrumbs(from, scope || panel ? (row ?? undefined) : undefined, { includeSelf: true });
        const leave = () => adapter.router.canGoBack()
            ? adapter.router.back()
            : adapter.router.replace(parent.href);
        const back = { label: `Back to ${parent.label}`, onPress: leave };
        if (validId &&
            (record.isPending || (parentVisible && !scope && !panel && lookupPending))) {
            return (_jsxs(View, { style: styles.screen, testID: "relationship-page-loading", children: [_jsx(ScreenHeader, { title: node?.title ?? "", breadcrumbs: crumbs, back: back }), _jsxs(View, { style: styles.stateBody, children: [_jsx(Skeleton, { variant: "text", lines: 2, "aria-label": "Loading" }), _jsx(Skeleton, { variant: "card", lines: 3 })] })] }));
        }
        if (!node || !validId || !parentVisible || !row || (!scope && !panel)) {
            return (_jsxs(View, { style: styles.screen, testID: "relationship-page-not-found", children: [_jsx(ScreenHeader, { title: node?.title ?? "Not found", breadcrumbs: crumbs, back: back }), _jsx(View, { style: styles.stateBody, children: _jsx(EmptyState, { icon: FileSearch, title: "Not found", description: "This page could not be found or you do not have access to it.", action: _jsx(Button, { variant: "outline", onPress: leave, children: `Back to ${parent.label}` }) }) })] }));
        }
        const instanceKey = `${from}/${id}/${rel}`;
        if (panel) {
            const PanelComponent = panel.Component;
            return (_jsxs(View, { style: styles.screen, testID: "relationship-page-panel", children: [_jsx(ScreenHeader, { title: panel.title, titleNumberOfLines: 1, breadcrumbs: crumbs, back: back }), _jsx(PanelComponent, { row: row, viewer: viewer, lookup: lookup }, instanceKey)] }));
        }
        const activeScope = scope;
        const listProps = {
            parent: row,
            rel: activeScope.slug,
            title: activeScope.spec.title,
            where: activeScope.where,
            criteria: activeScope.criteria,
            fixed: activeScope.fixed,
            initial: activeScope.initial,
            canCreate: activeScope.canCreate,
            via: formatVia(node, row.id, activeScope.slug),
            breadcrumbs: crumbs,
            back,
        };
        if (activeScope.spec.View) {
            const CustomView = activeScope.spec.View;
            return _jsx(CustomView, { ...listProps }, instanceKey);
        }
        const ListComponent = adapter.List;
        return (_jsx(ListComponent, { ...listProps, ref_: activeScope.child.ref }, instanceKey));
    };
    const RecordLink = ({ to, id, via, children, "aria-label": ariaLabel, style, textStyle, testID, }) => {
        const styles = useLinkStyles();
        const { touch } = useResponsive();
        const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
        const focusRing = useFocusRing(focusVisible);
        const node = nodeOf(to);
        const query = via ? formatQueryParams({ via }) : "";
        const href = node ? recordHref(node, id, query) : undefined;
        const link = getLinkProps({
            href,
            onPress: href ? () => adapter.router.push(href) : undefined,
        });
        const isTextChild = typeof children === "string" || typeof children === "number";
        const resolvedLabel = ariaLabel ?? (isTextChild ? String(children) : undefined);
        const content = isTextChild ? (_jsx(Text, { tone: "accent", style: [(hovered || pressed) && styles.underlined, textStyle], children: children })) : (children);
        if (!link) {
            return (_jsx(View, { style: style, testID: testID, children: content }));
        }
        return (_jsx(Pressable, { ...interactionProps, ...link, "aria-label": resolvedLabel, testID: testID, style: [styles.link, touch && styles.linkTouch, focusRing, style], children: content }));
    };
    return {
        RelationshipList,
        RelationshipPage,
        RecordLink,
        useBreadcrumbs,
        useRelationshipCounts,
    };
};
const usePageStyles = createThemedStyles(({ density, spacing }) => {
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
