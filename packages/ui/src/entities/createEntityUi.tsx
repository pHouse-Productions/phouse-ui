import { QueryClientContext, useQueryClient } from "@tanstack/react-query";
import { useContext, useEffect } from "react";
import { Pressable, View } from "react-native";
import type { Command } from "../components/commandModel";
import { EmptyState } from "../components/EmptyState";
import type { IconComponent } from "../components/icon";
import { getLinkProps } from "../components/linkProps";
import { RecordDetailView } from "../components/RecordDetailView";
import { ScreenHeader } from "../components/ScreenHeader";
import type { SideMenuItem } from "../components/sideMenuModel";
import { Skeleton } from "../components/Skeleton";
import { Text } from "../components/Text";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import {
  createRecordEngine,
  formatQueryParams,
  relationshipCriteria,
  type CountQueryOptions,
  type Criteria,
  type Lookup,
  type Panel as RecordPanel,
  type RecordAdapter,
  type RecordNode,
  type RecordQueryOptions,
  type Relationship as RecordRelationship,
  type RelationshipListProps,
  type RelationshipPageProps,
  type Row as RecordRow,
  type ScopedListProps,
} from "../records";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { normalizeEntityEntry } from "./bindEntityUi";
import {
  defaultAudienceMatcher,
  deriveNavigationItems,
  getEntityKey,
  getEntityTitle,
  isEntityInAudience,
  isNodeInAudience,
  isRowReadableByViewer,
  resolveNodeRecordHref,
  serializeKeyPart,
  type EntityLike,
  type EntitySource,
  type NodeLike,
} from "./core";
import { GeneratedEntityDetail } from "./entityDetail";
import { GeneratedEntityForm } from "./entityForm";
import { GeneratedEntityList } from "./entityList";
import type {
  BoundEntityUi,
  BoundNodeUi,
  EntityDetailProps,
  EntityFormProps,
  EntityListProps,
  EntityRecordLinkProps,
  EntityUi,
  EntityUiConfig,
  NodeRegistryEntry,
} from "./types";

const isBoundNode = <Viewer, Ref extends string>(
  entry: NodeRegistryEntry<Viewer, Ref>,
): entry is BoundNodeUi<Viewer, Ref, any> =>
  typeof entry === "object" && entry !== null && "node" in entry;

const unwrapNode = <Viewer, Ref extends string>(
  entry: NodeRegistryEntry<Viewer, Ref>,
): BoundNodeUi<Viewer, Ref, any> =>
  isBoundNode(entry) ? entry : { node: entry };

const resolveIcon = (
  icon: string | IconComponent | undefined,
  icons: Readonly<Record<string, IconComponent>> | undefined,
): IconComponent | undefined => {
  if (!icon) return undefined;
  if (typeof icon === "string") return icons?.[icon];
  return icon;
};

const buildWhereForRelationship = (
  filter: string,
  parentKey: string,
): Criteria => ({
  [filter]: filter.endsWith("Ids") ? [parentKey] : parentKey,
});

/**
 * Generates typed `List`, `Detail`, `Form`, `Hub`, `RelatedPage`, `RecordLink`,
 * `menu`, `commands`, and the underlying `phouse-ui/records` `engine` from
 * registered entity definitions, UI bindings, and plain navigation nodes.
 */
export const createEntityUi = <Viewer, Ref extends string>(
  config: EntityUiConfig<Viewer, Ref>,
): EntityUi<Viewer, Ref> => {
  const matchesAudience = config.matchesAudience ?? defaultAudienceMatcher;

  const entityMap = new Map<
    Ref,
    BoundEntityUi<Viewer, Ref, any, any, any, any>
  >();
  for (const [ref, entry] of Object.entries(config.entities) as [
    Ref,
    EntityUiConfig<Viewer, Ref>["entities"][Ref],
  ][]) {
    if (!entry) continue;
    entityMap.set(ref, normalizeEntityEntry(entry));
  }

  const nodeMap = new Map<Ref, BoundNodeUi<Viewer, Ref, any>>();
  for (const [ref, entry] of Object.entries(config.nodes ?? {}) as [
    Ref,
    NonNullable<EntityUiConfig<Viewer, Ref>["nodes"]>[Ref],
  ][]) {
    if (!entry) continue;
    nodeMap.set(ref, unwrapNode(entry));
  }

  const resolveEntity = (ref: Ref) => entityMap.get(ref);
  const resolveSource = (ref: Ref): EntitySource<any, any, any> => {
    const entry = entityMap.get(ref);
    return entry?.bindings.source ?? config.source(ref);
  };

  const isTargetInAudience = (
    ref: Ref,
    viewer: Viewer | undefined,
  ): boolean => {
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
  const isRefLabelAllowed = (ref: Ref, viewer: Viewer | undefined): boolean => {
    if (!entityMap.has(ref) && !nodeMap.has(ref)) return true;
    return isTargetInAudience(ref, viewer);
  };

  // Live bridge caches so minimal EntitySources (only `useRow`/`useCount`, without
  // `getRow`/`getCount` or custom `recordQuery`/`countQuery`) work seamlessly with `records`.
  const liveRowCache = new Map<string, RecordRow | null>();
  const liveCountCache = new Map<string, number>();

  // Forward declarations so `List`, `Detail`, `Form`, `Hub`, `RelatedPage`, and `engine` connect cleanly.
  const Form = (props: EntityFormProps<Ref>) => {
    const entry = entityMap.get(props.of);
    const viewer = config.useViewer();
    if (!entry) return null;

    const mode = props.mode ?? "create";
    const allowed = Boolean(
      viewer &&
      isEntityInAudience(entry.entity, viewer, matchesAudience) &&
      (mode === "create"
        ? entry.entity.access.create(viewer)
        : !props.row ||
          (isRowReadableByViewer(
            entry.entity,
            viewer,
            props.row,
            matchesAudience,
          ) &&
            entry.entity.access.update(viewer, props.row))),
    );
    if (!allowed) {
      return (
        <View testID={`entity-form-denied-${props.of}`}>
          <EmptyState
            title="Access denied"
            description="You do not have permission to edit this record."
          />
        </View>
      );
    }

    const rowKey = props.row ? getEntityKey(entry.entity, props.row) : "";
    const instanceKey = `${props.of}::${mode}::${rowKey}::${serializeKeyPart(props.fixed)}`;

    if (entry.bindings.Form) {
      const CustomForm = entry.bindings.Form;
      return <CustomForm key={instanceKey} {...props} />;
    }
    return (
      <GeneratedEntityForm
        key={instanceKey}
        props={props}
        runtime={{ entry, resolveEntity, resolveSource, config }}
      />
    );
  };

  const List = (props: EntityListProps<Ref>) => {
    const entry = entityMap.get(props.of);
    const viewer = config.useViewer();
    if (!entry) return null;

    // Audience gate BEFORE mounting inner list so unauthorized viewers trigger zero row queries.
    if (!isEntityInAudience(entry.entity, viewer, matchesAudience)) {
      return (
        <View testID={`entity-list-denied-${props.of}`}>
          <EmptyState
            title="Not found"
            description="This page could not be found or you do not have access to it."
          />
        </View>
      );
    }

    const effectiveScope = {
      ...(props.query ?? {}),
      ...(props.scoped?.criteria ?? {}),
    };
    const instanceKey = `${props.of}::${serializeKeyPart(effectiveScope)}`;

    if (entry.bindings.List) {
      const CustomList = entry.bindings.List;
      return <CustomList key={instanceKey} {...props} />;
    }
    return (
      <GeneratedEntityList
        key={instanceKey}
        props={props}
        runtime={{
          entry,
          resolveSource,
          isTargetInAudience,
          isRefLabelAllowed,
          Form,
          config,
        }}
      />
    );
  };

  // Build `RecordNode` map for `phouse-ui/records` across BOTH entities and level (d) nodes.
  const recordNodes = {} as Record<
    Ref,
    RecordNode<any, Viewer, Ref, Lookup<Ref>>
  >;

  for (const [ref, entry] of entityMap.entries()) {
    const { entity, bindings } = entry;
    const related: RecordRelationship<any, Viewer, Ref, Lookup<Ref>>[] = (
      entity.relationships ?? []
    ).map((rel) => ({
      key: rel.key,
      title: rel.title,
      to: rel.to as Ref,
      group: rel.group,
      count: rel.count,
      where: (row) =>
        buildWhereForRelationship(rel.filter, getEntityKey(entity, row)),
      fixed: (row) => ({ [rel.foreignKey]: getEntityKey(entity, row) }),
      visible: (row, viewer) => {
        if (!isTargetInAudience(rel.to as Ref, viewer)) return false;
        if (rel.visible) {
          return viewer !== undefined ? rel.visible(viewer, row) : false;
        }
        return true;
      },
      canCreate: rel.canCreate
        ? (row, viewer) =>
            viewer !== undefined ? rel.canCreate!(viewer, row) : false
        : undefined,
      View: bindings.relationshipViews?.[rel.key],
    }));

    const panels: RecordPanel<any, Viewer, Ref, Lookup<Ref>>[] = (
      bindings.panels ?? []
    ).map((panel) => ({
      key: panel.key,
      title: panel.title,
      group: panel.group,
      icon: resolveIcon(panel.icon, config.icons),
      placement: panel.placement ?? "inline",
      visible: panel.visible
        ? (row, viewer) => panel.visible!(row, viewer)
        : undefined,
      Component: ({ row, viewer }) => (
        <panel.Component row={row} viewer={viewer} />
      ),
    }));

    recordNodes[ref] = {
      ref,
      title: getEntityTitle(entity),
      path: entity.path,
      icon: resolveIcon(entity.icon, config.icons),
      heading: (row) => entity.heading(row),
      visible: (row, viewer) =>
        isRowReadableByViewer(entity, viewer, row, matchesAudience),
      parent: bindings.parent
        ? (row) => {
            const p = bindings.parent!(row);
            return p ? { ref: p.ref as Ref, id: p.id, rel: p.rel } : undefined;
          }
        : undefined,
      defaultCriteria: bindings.defaultCriteria,
      inScope: bindings.inScope,
      related,
      panels,
    };
  }

  for (const [ref, boundNode] of nodeMap.entries()) {
    if (recordNodes[ref]) continue;
    const { node } = boundNode;
    recordNodes[ref] = {
      ref,
      title: node.title,
      path: node.path,
      icon: resolveIcon(node.icon, config.icons),
      heading: (row) => (node.record ? node.record.heading(row) : node.title),
      visible: (_row, viewer) =>
        isNodeInAudience(node, viewer, matchesAudience),
      defaultCriteria: boundNode.defaultCriteria,
      inScope: boundNode.inScope,
    };
  }

  const recordQuery = (ref: Ref, id: string): RecordQueryOptions => {
    if (config.recordQuery) return config.recordQuery(ref, id);
    const entry = entityMap.get(ref);
    const source = entry ? resolveSource(ref) : undefined;
    if (source?.getRow) {
      const read = source.getRow;
      return {
        queryKey: ["phouse-entities", "record", ref, id] as const,
        queryFn: async () => {
          const found = await read(id);
          if (!found) return null;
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
        queryKey: ["phouse-entities", "record", ref, id] as const,
        queryFn: async () => liveRowCache.get(cacheKey) ?? null,
        initialData: cached,
      };
    }
    // Plain nodes without `recordQuery` resolve cleanly to `null` instead of hanging pending.
    return {
      queryKey: ["phouse-entities", "record", ref, id] as const,
      queryFn: async () => null,
    };
  };

  const countQuery = (ref: Ref, criteria: Criteria): CountQueryOptions => {
    if (config.countQuery) return config.countQuery(ref, criteria);
    const entry = entityMap.get(ref);
    const source = entry ? resolveSource(ref) : undefined;
    if (source?.getCount) {
      const read = source.getCount;
      return {
        queryKey: ["phouse-entities", "count", ref, criteria] as const,
        queryFn: async () => await read(criteria),
      };
    }
    const cacheKey = `${ref}::${serializeKeyPart(criteria)}`;
    if (liveCountCache.has(cacheKey)) {
      const cached = liveCountCache.get(cacheKey)!;
      return {
        queryKey: ["phouse-entities", "count", ref, criteria] as const,
        queryFn: async () => liveCountCache.get(cacheKey) ?? cached,
        initialData: cached,
      };
    }
    return {
      queryKey: ["phouse-entities", "count", ref, criteria] as const,
      queryFn: async () => 0,
      enabled: false,
    };
  };

  const ScopedEntityList = ({
    ref_,
    ...scoped
  }: ScopedListProps<RecordRow> & { ref_: Ref }) => {
    if (entityMap.has(ref_)) {
      return <List of={ref_} scoped={scoped} />;
    }
    const boundNode = nodeMap.get(ref_);
    if (boundNode?.List) {
      const NodeList = boundNode.List;
      return <NodeList ref_={ref_} {...scoped} />;
    }
    return (
      <EmptyState
        title={scoped.title}
        description="No list view is registered for this item."
      />
    );
  };

  const adapter: RecordAdapter<Viewer, Ref, Lookup<Ref>> = {
    useViewer: config.useViewer,
    nodes: recordNodes,
    recordQuery,
    countQuery,
    useLookup:
      config.useLookup ??
      (() => ({ lookup: (() => undefined) as Lookup<Ref>, pending: false })),
    router: config.router,
    isValidId: config.isValidId ?? ((_ref, id) => id.trim().length > 0),
    scopedParamKeys: config.scopedParamKeys,
    trimTrail: config.trimTrail,
    List: ScopedEntityList,
  };

  const engine = createRecordEngine(adapter);

  // Syncs a minimal source's `useCount(criteria)` into React Query for `Hub`.
  const MinimalCountBridge = ({
    targetRef,
    criteria,
  }: {
    targetRef: Ref;
    criteria: Criteria;
  }) => {
    const queryClient = useQueryClient();
    const countState = resolveSource(targetRef).useCount(criteria);
    const cacheKey = `${targetRef}::${serializeKeyPart(criteria)}`;
    const hasCount = !countState.loading && typeof countState.data === "number";
    if (hasCount) {
      liveCountCache.set(cacheKey, countState.data);
    }
    useEffect(() => {
      if (!hasCount) return;
      liveCountCache.set(cacheKey, countState.data);
      queryClient.setQueryData(
        ["phouse-entities", "count", targetRef, criteria],
        countState.data,
      );
    }, [queryClient, targetRef, cacheKey, hasCount, countState.data]);
    return null;
  };

  const Hub = (props: RelationshipListProps<Ref>) => {
    const viewer = config.useViewer();
    const entry = entityMap.get(props.from);
    if (!entry) return <engine.RelationshipList {...props} />;
    if (
      !isRowReadableByViewer(entry.entity, viewer, props.row, matchesAudience)
    ) {
      return null;
    }

    const minimalBridges: {
      key: string;
      targetRef: Ref;
      criteria: Criteria;
    }[] = [];
    if (!config.countQuery) {
      const parentKey = getEntityKey(entry.entity, props.row);
      for (const rel of entry.entity.relationships ?? []) {
        if (rel.count === false) continue;
        const targetRef = rel.to as Ref;
        if (!entityMap.has(targetRef)) continue;
        if (!isTargetInAudience(targetRef, viewer)) continue;
        if (
          rel.visible &&
          (viewer === undefined || !rel.visible(viewer, props.row))
        ) {
          continue;
        }
        const targetSource = resolveSource(targetRef);
        if (targetSource.getCount) continue;
        const childNode = recordNodes[targetRef];
        const where = buildWhereForRelationship(rel.filter, parentKey);
        const criteria = relationshipCriteria(childNode, where);
        minimalBridges.push({ key: rel.key, targetRef, criteria });
      }
    }

    return (
      <>
        {minimalBridges.map((bridge) => (
          <MinimalCountBridge
            key={bridge.key}
            targetRef={bridge.targetRef}
            criteria={bridge.criteria}
          />
        ))}
        <engine.RelationshipList {...props} />
      </>
    );
  };

  // Bridges a minimal source's `useRow(id)` into React Query so `RelatedPage` never hangs.
  const MinimalSourceRelatedPage = ({
    from,
    id,
    rel,
    entry,
  }: RelationshipPageProps<Ref> & {
    entry: BoundEntityUi<Viewer, Ref, any, any, any, any>;
  }) => {
    const styles = useBridgeStyles();
    const queryClient = useQueryClient();
    const rowState = resolveSource(from).useRow(id);
    const cacheKey = `${from}::${id}`;
    const normalized: RecordRow | null = rowState.data
      ? { ...rowState.data, id: getEntityKey(entry.entity, rowState.data) }
      : null;

    // Cache whenever `data` exists (including during refresh while `loading` is true)
    // or once initial load settles, so `RelatedPage` never flashes "Not found" on refresh.
    const hasReadyRow = normalized !== null || !rowState.loading;
    if (hasReadyRow) {
      liveRowCache.set(cacheKey, normalized);
    }

    useEffect(() => {
      if (!hasReadyRow) return;
      liveRowCache.set(cacheKey, normalized);
      queryClient.setQueryData(
        ["phouse-entities", "record", from, id],
        normalized,
      );
    }, [queryClient, from, id, cacheKey, hasReadyRow, normalized]);

    if (rowState.loading && !rowState.data) {
      return (
        <View style={styles.screen} testID="relationship-page-loading">
          <ScreenHeader title={getEntityTitle(entry.entity)} />
          <View style={styles.stateBody}>
            <Skeleton variant="text" lines={2} aria-label="Loading" />
            <Skeleton variant="card" lines={3} />
          </View>
        </View>
      );
    }

    return <engine.RelationshipPage from={from} id={id} rel={rel} />;
  };

  const RelatedPage = (props: RelationshipPageProps<Ref>) => {
    const styles = useBridgeStyles();
    const viewer = config.useViewer();
    const entry = entityMap.get(props.from);
    if (entry && !isEntityInAudience(entry.entity, viewer, matchesAudience)) {
      return (
        <View style={styles.screen} testID="relationship-page-not-found">
          <ScreenHeader title="Not found" />
          <View style={styles.stateBody}>
            <EmptyState
              title="Not found"
              description="This page could not be found or you do not have access to it."
            />
          </View>
        </View>
      );
    }
    if (entry && !config.recordQuery && !resolveSource(props.from).getRow) {
      return (
        <MinimalSourceRelatedPage
          key={`${props.from}::${props.id}::${props.rel}`}
          {...props}
          entry={entry}
        />
      );
    }
    return <engine.RelationshipPage {...props} />;
  };

  // Custom-path-aware RecordLink sharing `resolveNodeRecordHref` with `List` rows.
  const CustomHrefRecordLink = ({
    href,
    children,
    "aria-label": ariaLabel,
    style,
    textStyle,
    testID,
  }: {
    href: string;
    children: EntityRecordLinkProps<Ref>["children"];
    "aria-label"?: string;
    style?: EntityRecordLinkProps<Ref>["style"];
    textStyle?: EntityRecordLinkProps<Ref>["textStyle"];
    testID?: string;
  }) => {
    const styles = useLinkStyles();
    const { touch } = useResponsive();
    const { hovered, pressed, focusVisible, interactionProps } =
      useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const link = getLinkProps({
      href,
      onPress: () => config.router.push(href),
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

  const RecordLink = ({ row, ...props }: EntityRecordLinkProps<Ref>) => {
    const viewer = config.useViewer();
    const queryClient = useContext(QueryClientContext);
    const targetNode =
      entityMap.get(props.to)?.entity ?? nodeMap.get(props.to)?.node;
    const targetInAudience = isTargetInAudience(props.to, viewer);
    const { lookup } = config.useLookup
      ? config.useLookup([])
      : { lookup: undefined };

    let resolvedRow: Record<string, unknown> | undefined;
    if (targetInAudience && targetNode?.record?.path) {
      resolvedRow = row;
      if (!resolvedRow && lookup) {
        resolvedRow = lookup(props.to, props.id) as
          Record<string, unknown> | undefined;
      }
      if (!resolvedRow && queryClient) {
        const customCached = config.recordQuery
          ? queryClient.getQueryData<Record<string, unknown> | null>(
              config.recordQuery(props.to, props.id).queryKey,
            )
          : undefined;
        const builtInCached =
          customCached ??
          queryClient.getQueryData<Record<string, unknown> | null>([
            "phouse-entities",
            "record",
            props.to,
            props.id,
          ]);
        if (builtInCached) resolvedRow = builtInCached;
      }
    }

    if (targetInAudience && targetNode?.record?.path && resolvedRow) {
      const query = props.via ? formatQueryParams({ via: props.via }) : "";
      const href = resolveNodeRecordHref(
        targetNode,
        props.id,
        resolvedRow,
        query,
      );
      return (
        <CustomHrefRecordLink
          href={href}
          aria-label={props["aria-label"]}
          style={props.style}
          textStyle={props.textStyle}
          testID={props.testID}
        >
          {props.children}
        </CustomHrefRecordLink>
      );
    }

    return <engine.RecordLink {...props} />;
  };

  const Detail = (props: EntityDetailProps<Ref>) => {
    const entry = entityMap.get(props.of);
    const viewer = config.useViewer();
    if (!entry) return null;

    // Audience gate BEFORE mounting inner detail so unauthorized viewers trigger zero row queries.
    if (!isEntityInAudience(entry.entity, viewer, matchesAudience)) {
      return (
        <View testID={`entity-detail-${props.of}`}>
          <RecordDetailView title="" missing />
        </View>
      );
    }

    const instanceKey = `${props.of}::${props.id}`;

    if (entry.bindings.Detail) {
      const CustomDetail = entry.bindings.Detail;
      return <CustomDetail key={instanceKey} {...props} />;
    }
    return (
      <GeneratedEntityDetail
        key={instanceKey}
        props={props}
        runtime={{
          entry,
          resolveSource,
          isTargetInAudience,
          isRefLabelAllowed,
          Form,
          Hub,
          RecordLink,
          engine,
          config,
        }}
      />
    );
  };

  const allEntities: EntityLike<Viewer, Ref, any>[] = [
    ...entityMap.values(),
  ].map((item) => item.entity);
  const allNodes: NodeLike<Viewer, Ref, any>[] = [...nodeMap.values()].map(
    (item) => item.node,
  );

  const menu = (viewer: Viewer | undefined): SideMenuItem[] =>
    deriveNavigationItems({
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

  const commands = (viewer: Viewer | undefined): Command[] =>
    deriveNavigationItems({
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
