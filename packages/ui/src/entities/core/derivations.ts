import {
  formatEntityValue,
  getEntityTitle,
  parseRelationshipCountColumn,
  readEntityValue,
  resolveFieldMeta,
  type FormatEntityValueOptions,
} from "./format";
import type {
  AudienceMatcher,
  EntityFieldHint,
  EntityLike,
  EntityTableLike,
  NavigationItem,
  NodeLike,
} from "./types";

export type ColumnSpec = {
  readonly key: string;
  readonly defaultHidden: boolean;
};

/** Combines `table.columns` and `table.hidden` into an ordered, deduplicated list. */
export const resolveTableColumns = (
  table: Pick<EntityTableLike, "columns" | "hidden">,
): ColumnSpec[] => {
  const seen = new Set<string>();
  const result: ColumnSpec[] = [];
  for (const key of table.columns) {
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ key, defaultHidden: false });
  }
  for (const key of table.hidden ?? []) {
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ key, defaultHidden: true });
  }
  return result;
};

export type MobileCardSlot =
  "title" | "value" | "subtitle" | "status" | "meta" | "hidden";

/** Maps an entity's `table.mobile` declaration to a `RecordColumn.mobile` slot. */
export const resolveMobileSlot = (
  table: Pick<EntityTableLike, "mobile">,
  key: string,
): MobileCardSlot => {
  const { mobile } = table;
  if (mobile.title === key) return "title";
  if (mobile.badge === key) return "status";
  if (mobile.subtitle === key) return "subtitle";
  if (mobile.value === key) return "value";
  if (mobile.meta?.includes(key)) return "meta";
  return "hidden";
};

/**
 * Resolves the raw comparable sort value for a column, honoring `hint.sortBy`
 * and `<relationship>.count` batch count maps.
 */
export const resolveColumnSortValue = <
  Row extends Readonly<Record<string, unknown>>,
>(
  entity: Pick<EntityLike<any, any, Row>, "ui" | "relationships">,
  row: Row,
  key: string,
  getCount?: (relKey: string, row: Row) => number | undefined,
): string | number | Date | null | undefined => {
  const relKey = parseRelationshipCountColumn(key);
  if (relKey) {
    const count = getCount?.(relKey, row);
    return typeof count === "number" ? count : null;
  }
  const meta = resolveFieldMeta(entity, key);
  const sortKey = meta.hint?.sortBy ?? key;
  const raw = readEntityValue(entity, row, sortKey);
  if (
    raw === null ||
    raw === undefined ||
    typeof raw === "string" ||
    typeof raw === "number" ||
    raw instanceof Date
  ) {
    return raw;
  }
  if (typeof raw === "boolean") return raw ? "true" : "false";
  return String(raw);
};

/** Infers the `RecordQuery` value type (`"string" | "number" | "date"`) honoring `sortBy`. */
export const resolveColumnValueType = (
  entity: Pick<EntityLike<any, any, any>, "ui" | "relationships">,
  key: string,
): "string" | "number" | "date" => {
  if (parseRelationshipCountColumn(key)) return "number";
  const meta = resolveFieldMeta(entity, key);
  const targetMeta = meta.hint?.sortBy
    ? resolveFieldMeta(entity, meta.hint.sortBy)
    : meta;
  const as = targetMeta.format?.as;
  if (as === "money" || as === "number" || as === "percent") return "number";
  if (as === "date" || as === "datetime") return "date";
  return "string";
};

/**
 * Deterministically serializes an object or primitive (with sorted keys) for
 * stable component keying across parent/filter/fixed-value changes.
 */
export const serializeKeyPart = (value: unknown): string => {
  if (value === undefined) return "undefined";
  if (value === null) return "null";
  if (value instanceof Date) return `Date(${value.toISOString()})`;
  if (typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map(serializeKeyPart).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${serializeKeyPart(v)}`)
    .join(",")}}`;
};

/** Builds the searchable text for `row` using only visible fields listed in `table.search`. */
export const buildEntitySearchText = <
  Viewer,
  Row extends Readonly<Record<string, unknown>>,
>(
  entity: Pick<EntityLike<Viewer, any, Row>, "ui" | "relationships">,
  row: Row,
  options?: FormatEntityValueOptions & { readonly viewer?: Viewer },
): string =>
  entity.ui.table.search
    .flatMap((key) => {
      const meta = resolveFieldMeta(entity, key);
      if (!isFieldVisibleToViewer(meta.hint, options?.viewer, row)) return [];
      const raw = readEntityValue(entity, row, key);
      if (raw === null || raw === undefined || raw === "") return [];
      const rawText = raw instanceof Date ? raw.toISOString() : String(raw);
      const formatted = formatEntityValue(raw, meta.format, row, options);
      return formatted !== rawText ? [rawText, formatted] : [rawText];
    })
    .join(" ");

/** Default audience matcher: permits everything when an app does not supply its own matcher. */
export const defaultAudienceMatcher = (
  _viewer: unknown,
  _audience: readonly string[],
): boolean => true;

/** Checks whether a field hint is visible to `viewer` (and optional `row`). */
export const isFieldVisibleToViewer = <Viewer, Row>(
  hint: Pick<EntityFieldHint<Viewer, Row>, "visible"> | undefined,
  viewer: Viewer | undefined,
  row?: Row,
): boolean => {
  if (!hint?.visible) return true;
  if (viewer === undefined) return false;
  return hint.visible(viewer, row);
};

/** Checks whether an entity's audience includes `viewer`. */
export const isEntityInAudience = <Viewer>(
  entity: Pick<EntityLike<Viewer, any, any>, "access">,
  viewer: Viewer | undefined,
  matchesAudience: AudienceMatcher<Viewer> = defaultAudienceMatcher,
): boolean => matchesAudience(viewer, entity.access.audience);

/** Checks whether a plain navigation node's audience includes `viewer`. */
export const isNodeInAudience = <Viewer>(
  node: Pick<NodeLike<Viewer, any, any>, "audience">,
  viewer: Viewer | undefined,
  matchesAudience: AudienceMatcher<Viewer> = defaultAudienceMatcher,
): boolean => matchesAudience(viewer, node.audience);

/** Checks both audience and row-level `access.read` for a viewer. */
export const isRowReadableByViewer = <
  Viewer,
  Row extends Readonly<Record<string, unknown>>,
>(
  entity: Pick<EntityLike<Viewer, any, Row>, "access">,
  viewer: Viewer | undefined,
  row: Row,
  matchesAudience: AudienceMatcher<Viewer> = defaultAudienceMatcher,
): boolean => {
  if (!isEntityInAudience(entity, viewer, matchesAudience)) return false;
  if (!entity.access.read) return true;
  if (viewer === undefined) return false;
  return entity.access.read(viewer, row);
};

/**
 * Derives the shared navigation list (used by `menu` and `commands`) across both
 * entities and plain `NodeDefinition` entries, filtered by `matchesAudience`.
 */
export const deriveNavigationItems = <Viewer, Ref extends string>({
  entities,
  nodes,
  viewer,
  matchesAudience = defaultAudienceMatcher,
}: {
  entities: readonly EntityLike<Viewer, Ref, any>[];
  nodes: readonly NodeLike<Viewer, Ref, any>[];
  viewer: Viewer | undefined;
  matchesAudience?: AudienceMatcher<Viewer>;
}): NavigationItem<Ref>[] => {
  const items: NavigationItem<Ref>[] = [];
  const seen = new Set<string>();
  for (const entity of entities) {
    if (seen.has(entity.ref)) continue;
    if (!isEntityInAudience(entity, viewer, matchesAudience)) continue;
    seen.add(entity.ref);
    items.push({
      ref: entity.ref,
      title: getEntityTitle(entity),
      path: entity.path,
      icon: entity.icon,
      keywords: entity.keywords,
      kind: "entity",
    });
  }
  for (const node of nodes) {
    if (seen.has(node.ref)) continue;
    if (!isNodeInAudience(node, viewer, matchesAudience)) continue;
    seen.add(node.ref);
    items.push({
      ref: node.ref,
      title: node.title,
      path: node.path,
      icon: node.icon,
      keywords: node.keywords,
      kind: "node",
    });
  }
  return items;
};

/**
 * Saved-ID retry guard controller for `Form` create submissions with `afterSave`.
 * If `create` succeeds and `afterSave` throws, retrying NEVER calls `create` a
 * second time; optional `onRetryExisting` can sync edits via `update` before
 * re-running unfinished `afterSave` steps.
 */
export const createAfterSaveGuard = <Row>() => {
  let savedRow: Row | null = null;
  const completedSteps = new Set<string>();

  return {
    getSavedRow: (): Row | null => savedRow,
    reset: (): void => {
      savedRow = null;
      completedSteps.clear();
    },
    run: async ({
      create,
      onRetryExisting,
      steps,
    }: {
      create: () => Promise<Row>;
      onRetryExisting?: (existing: Row) => Promise<Row>;
      steps: readonly {
        id: string;
        fn: (row: Row) => void | Promise<void>;
      }[];
    }): Promise<Row> => {
      if (savedRow === null) {
        savedRow = await create();
        completedSteps.clear();
      } else if (onRetryExisting) {
        savedRow = await onRetryExisting(savedRow);
      }
      const row = savedRow;
      for (const step of steps) {
        if (completedSteps.has(step.id)) continue;
        await step.fn(row);
        completedSteps.add(step.id);
      }
      savedRow = null;
      completedSteps.clear();
      return row;
    },
  };
};
