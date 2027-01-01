import { hashKey, useQueries, useQuery } from "@tanstack/react-query";
import BarChart3 from "lucide-react-native/icons/bar-chart-3";
import FileSearch from "lucide-react-native/icons/file-search";
import List from "lucide-react-native/icons/list";
import { Pressable, View, useWindowDimensions } from "react-native";
import type { Breadcrumb } from "../components/Breadcrumbs";
import { Button } from "../components/Button";
import { EmptyState } from "../components/EmptyState";
import { getLinkProps } from "../components/linkProps";
import { ResponsiveGrid } from "../components/ResponsiveGrid";
import { ScreenHeader } from "../components/ScreenHeader";
import { SettingsGroup } from "../components/SettingsGroup";
import { SettingsRow } from "../components/SettingsRow";
import { Skeleton } from "../components/Skeleton";
import { Text } from "../components/Text";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { breakpoints } from "../tokens/scales";
import {
  MAX_BREADCRUMB_PARENTS,
  buildBreadcrumbs,
  fitBreadcrumbs,
  formatQueryParams,
  formatVia,
  groupPanels,
  groupRelationships,
  parseVia,
  recordHref,
  relationshipCriteria,
  relationshipHref,
  relationshipScope,
  relationshipSlug,
  stripScopedParams,
  visiblePanels,
  visibleRelationships,
  type Lookup,
  type ParentLink,
  type Row,
  type ScopedListProps,
} from "./core";
import type {
  CountQueryOptions,
  RecordAdapter,
  RecordEngine,
  RecordLinkProps,
  RecordNode,
  RelationshipListProps,
  RelationshipPageProps,
  UseBreadcrumbsOptions,
  UseBreadcrumbsResult,
} from "./types";

const disabledRecordQuery = (tag: string) => ({
  queryKey: ["__phouse_records_disabled__", tag] as const,
  queryFn: async () => null,
  enabled: false,
});

/**
 * Creates a typed set of record-navigation components and hooks backed by an app adapter.
 * Keeps viewer, ref names, lookup helpers, queries, and routing cleanly owned by the app.
 */
export const createRecordEngine = <
  Viewer,
  Ref extends string,
  L extends Lookup<Ref> = Lookup<Ref>,
>(
  adapter: RecordAdapter<Viewer, Ref, L>,
): RecordEngine<Ref> => {
  const nodeOf = (ref: Ref): RecordNode<any, Viewer, Ref, L> | undefined =>
    adapter.nodes[ref];

  const refOfPath = (path: string): Ref | undefined =>
    (Object.keys(adapter.nodes) as Ref[]).find(
      (ref) => adapter.nodes[ref]?.path === path,
    );

  const navigateUp = (href: string): void => {
    if (adapter.router.navigateUp) adapter.router.navigateUp(href);
    else adapter.router.push(href);
  };

  const useParentRow = (
    link: ParentLink<Ref> | undefined,
  ): Row | null | undefined => {
    const valid = Boolean(link && adapter.isValidId(link.ref, link.id));
    const options =
      link && valid
        ? adapter.recordQuery(link.ref, link.id)
        : disabledRecordQuery(link ? `${link.ref}:${link.id}` : "none");
    const query = useQuery({
      ...options,
      enabled: valid ? options.enabled : false,
    });
    if (!link) return undefined;
    if (!valid) return null;
    // Preserve stale loaded data during a failed background refetch.
    if (query.data !== undefined) return query.data;
    if (query.isPending) return undefined;
    if (query.isError) return null;
    return null;
  };

  const useCountMap = (
    node: RecordNode<any, Viewer, Ref, L> | undefined,
    row: Row | undefined,
    viewer: Viewer | undefined,
    lookup: L,
  ): ReadonlyMap<string, number> => {
    const scopes =
      row && node
        ? visibleRelationships(node, row, viewer, nodeOf, lookup)
        : [];
    const counted = scopes.filter(({ spec }) => spec.count !== false);

    // Deduplicate identical query keys (order-independently) so React Query never receives duplicate observers.
    const uniqueByKey = new Map<
      string,
      { options: CountQueryOptions; keys: string[] }
    >();
    for (const { spec, child, where } of counted) {
      const options = adapter.countQuery(
        child.ref,
        relationshipCriteria(child, where),
      );
      const dedupeKey = hashKey(options.queryKey);
      const existing = uniqueByKey.get(dedupeKey);
      if (existing) existing.keys.push(spec.key);
      else uniqueByKey.set(dedupeKey, { options, keys: [spec.key] });
    }
    const unique = [...uniqueByKey.values()];

    return useQueries({
      queries: unique.map(({ options }) => options),
      combine: (results) => {
        const counts = new Map<string, number>();
        results.forEach(({ data }, index) => {
          // Keeps cached stale counts on failed background refresh; hides missing/failed initial counts.
          if (typeof data !== "number") return;
          for (const key of unique[index]?.keys ?? []) {
            counts.set(key, data);
          }
        });
        return counts;
      },
    });
  };

  const useRelationshipCounts = (
    ref: Ref,
    row: Row | undefined,
  ): ReadonlyMap<string, number> => {
    const viewer = adapter.useViewer();
    const node = nodeOf(ref);
    const parentVisible = Boolean(
      row && node && (!node.visible || node.visible(row, viewer)),
    );
    const { lookup } = adapter.useLookup(parentVisible && row ? [row] : []);
    return useCountMap(
      parentVisible ? node : undefined,
      parentVisible ? row : undefined,
      viewer,
      lookup,
    );
  };

  const useBreadcrumbs = (
    ref: Ref,
    row: Row | undefined,
    { includeSelf = false }: UseBreadcrumbsOptions = {},
  ): UseBreadcrumbsResult => {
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
    const rowVisible = Boolean(
      row && node && (!node.visible || node.visible(row, viewer)),
    );
    const viaNode = via ? nodeOf(via.ref) : undefined;
    const viaVisible = Boolean(
      viaRow &&
      viaNode &&
      (!viaNode.visible || viaNode.visible(viaRow, viewer)),
    );
    const lookupRows: Row[] = [];
    if (rowVisible && row) lookupRows.push(row);
    if (viaVisible && viaRow) lookupRows.push(viaRow);
    const { lookup, pending: lookupPending } = adapter.useLookup(lookupRows);

    const keyOf = (r: Ref, id: string) => `${r}:${id}`;
    const loaded = new Map<string, Row | null | undefined>();
    if (via) {
      loaded.set(
        keyOf(via.ref, via.id),
        viaVisible && lookupPending ? undefined : viaRow,
      );
    }

    const build = () => {
      if (!node) return { crumbs: [], missing: undefined };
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
      if (
        link &&
        found !== undefined &&
        !loaded.has(keyOf(link.ref, link.id))
      ) {
        loaded.set(keyOf(link.ref, link.id), found);
        trail = build();
      }
    }

    const fallbackParent = node
      ? { label: node.title, href: `${node.path}${query}` }
      : { label: "Back", href: "/" };
    const last = trail.crumbs[trail.crumbs.length - 1];
    const parent =
      last && last.href
        ? { label: last.label, href: last.href }
        : fallbackParent;

    const room = Math.max(width - (width >= breakpoints.wide ? 320 : 32), 160);
    const crumbs: Breadcrumb[] = fitBreadcrumbs(trail.crumbs, room).map(
      ({ label, href }) => ({
        label,
        href,
        onPress: href ? () => navigateUp(href) : undefined,
      }),
    );

    return { crumbs, parent };
  };

  const RelationshipList = ({ from, row }: RelationshipListProps<Ref>) => {
    const viewer = adapter.useViewer();
    const node = nodeOf(from);
    const parentVisible = Boolean(
      node && (!node.visible || node.visible(row, viewer)),
    );
    const { lookup } = adapter.useLookup(parentVisible ? [row] : []);
    const counts = useCountMap(
      parentVisible ? node : undefined,
      parentVisible ? row : undefined,
      viewer,
      lookup,
    );
    if (!node || !parentVisible) return null;

    const scopes = visibleRelationships(node, row, viewer, nodeOf, lookup);
    const panels = visiblePanels(node, "page", row, viewer, lookup);
    const groups = groupRelationships(scopes);
    const panelGroups = groupPanels(panels);
    const sections = groups.length + panelGroups.length;
    if (sections === 0) return null;

    return (
      <ResponsiveGrid
        columns={{ sm: 1, lg: Math.min(sections, 2) }}
        measure="container"
      >
        {groups.map((group) => (
          <SettingsGroup key={group.title} title={group.title}>
            {group.scopes.map((scope) => {
              const href = relationshipHref(node, row.id, scope.slug);
              const count = counts.get(scope.spec.key);
              return (
                <SettingsRow
                  key={scope.spec.key}
                  icon={scope.spec.icon ?? scope.child.icon ?? List}
                  label={scope.spec.title}
                  value={
                    count !== undefined ? count.toLocaleString() : undefined
                  }
                  href={href}
                  onPress={() => adapter.router.push(href)}
                />
              );
            })}
          </SettingsGroup>
        ))}
        {panelGroups.map((group) => (
          <SettingsGroup key={group.title} title={group.title}>
            {group.panels.map((panel) => {
              const href = relationshipHref(node, row.id, panel.key);
              return (
                <SettingsRow
                  key={panel.key}
                  icon={panel.icon ?? BarChart3}
                  label={panel.title}
                  href={href}
                  onPress={() => adapter.router.push(href)}
                />
              );
            })}
          </SettingsGroup>
        ))}
      </ResponsiveGrid>
    );
  };

  const RelationshipPage = ({ from, id, rel }: RelationshipPageProps<Ref>) => {
    const styles = usePageStyles();
    const viewer = adapter.useViewer();
    const node = nodeOf(from);
    const validId = Boolean(node) && adapter.isValidId(from, id);

    const queryOptions =
      node && validId
        ? adapter.recordQuery(from, id)
        : disabledRecordQuery(`${from}:${id}`);
    const record = useQuery({
      ...queryOptions,
      enabled: validId ? queryOptions.enabled : false,
    });
    // Preserve stale loaded data if a background refetch fails; treat errors as not-found only when no data exists.
    const row = validId ? (record.data ?? null) : null;
    // Evaluate parent visibility before `useLookup` so hidden parents never trigger lookup queries.
    const parentVisible = Boolean(
      row && node && (!node.visible || node.visible(row, viewer)),
    );
    const { lookup, pending: lookupPending } = adapter.useLookup(
      parentVisible && row ? [row] : [],
    );

    const scope =
      parentVisible && row && node
        ? relationshipScope(node, rel, row, viewer, nodeOf, lookup)
        : undefined;
    const panel =
      parentVisible && row && node
        ? visiblePanels(node, "page", row, viewer, lookup).find(
            (item) => relationshipSlug(item.key) === rel,
          )
        : undefined;

    // Only pass the parent row to breadcrumbs when visible and authorized so hidden
    // parents/relationships never leak their heading or existence.
    const { crumbs, parent } = useBreadcrumbs(
      from,
      scope || panel ? (row ?? undefined) : undefined,
      { includeSelf: true },
    );

    const leave = () =>
      adapter.router.canGoBack()
        ? adapter.router.back()
        : adapter.router.replace(parent.href);
    const back = { label: `Back to ${parent.label}`, onPress: leave };

    if (
      validId &&
      (record.isPending || (parentVisible && !scope && !panel && lookupPending))
    ) {
      return (
        <View style={styles.screen} testID="relationship-page-loading">
          <ScreenHeader
            title={node?.title ?? ""}
            breadcrumbs={crumbs}
            back={back}
          />
          <View style={styles.stateBody}>
            <Skeleton variant="text" lines={2} aria-label="Loading" />
            <Skeleton variant="card" lines={3} />
          </View>
        </View>
      );
    }

    if (!node || !validId || !parentVisible || !row || (!scope && !panel)) {
      return (
        <View style={styles.screen} testID="relationship-page-not-found">
          <ScreenHeader
            title={node?.title ?? "Not found"}
            breadcrumbs={crumbs}
            back={back}
          />
          <View style={styles.stateBody}>
            <EmptyState
              icon={FileSearch}
              title="Not found"
              description="This page could not be found or you do not have access to it."
              action={
                <Button variant="outline" onPress={leave}>
                  {`Back to ${parent.label}`}
                </Button>
              }
            />
          </View>
        </View>
      );
    }

    const instanceKey = `${from}/${id}/${rel}`;

    if (panel) {
      const PanelComponent = panel.Component;
      return (
        <View style={styles.screen} testID="relationship-page-panel">
          <ScreenHeader
            title={panel.title}
            titleNumberOfLines={1}
            breadcrumbs={crumbs}
            back={back}
          />
          <PanelComponent
            key={instanceKey}
            row={row}
            viewer={viewer}
            lookup={lookup}
          />
        </View>
      );
    }

    const activeScope = scope!;
    const listProps: ScopedListProps<Row> = {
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
      return <CustomView key={instanceKey} {...listProps} />;
    }

    const ListComponent = adapter.List;
    return (
      <ListComponent
        key={instanceKey}
        {...listProps}
        ref_={activeScope.child.ref}
      />
    );
  };

  const RecordLink = ({
    to,
    id,
    via,
    children,
    "aria-label": ariaLabel,
    style,
    textStyle,
    testID,
  }: RecordLinkProps<Ref>) => {
    const styles = useLinkStyles();
    const { touch } = useResponsive();
    const { hovered, pressed, focusVisible, interactionProps } =
      useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const node = nodeOf(to);
    const query = via ? formatQueryParams({ via }) : "";
    const href = node ? recordHref(node, id, query) : undefined;
    const link = getLinkProps({
      href,
      onPress: href ? () => adapter.router.push(href) : undefined,
    });
    const isTextChild =
      typeof children === "string" || typeof children === "number";
    const resolvedLabel =
      ariaLabel ?? (isTextChild ? String(children) : undefined);

    const content = isTextChild ? (
      <Text
        tone="accent"
        style={[(hovered || pressed) && styles.underlined, textStyle]}
      >
        {children}
      </Text>
    ) : (
      children
    );

    if (!link) {
      return (
        <View style={style} testID={testID}>
          {content}
        </View>
      );
    }

    return (
      <Pressable
        {...interactionProps}
        {...link}
        aria-label={resolvedLabel}
        testID={testID}
        style={[styles.link, touch && styles.linkTouch, focusRing, style]}
      >
        {content}
      </Pressable>
    );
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
