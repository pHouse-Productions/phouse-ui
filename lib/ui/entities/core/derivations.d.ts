import { type FormatEntityValueOptions } from "./format.js";
import type { AudienceMatcher, EntityFieldHint, EntityLike, EntityTableLike, NavigationItem, NodeLike } from "./types.js";
export type ColumnSpec = {
    readonly key: string;
    readonly defaultHidden: boolean;
};
/** Combines `table.columns` and `table.hidden` into an ordered, deduplicated list. */
export declare const resolveTableColumns: (table: Pick<EntityTableLike, "columns" | "hidden">) => ColumnSpec[];
export type MobileCardSlot = "title" | "value" | "subtitle" | "status" | "meta" | "hidden";
/** Maps an entity's `table.mobile` declaration to a `RecordColumn.mobile` slot. */
export declare const resolveMobileSlot: (table: Pick<EntityTableLike, "mobile">, key: string) => MobileCardSlot;
/**
 * Resolves the raw comparable sort value for a column, honoring `hint.sortBy`
 * and `<relationship>.count` batch count maps.
 */
export declare const resolveColumnSortValue: <Row extends Readonly<Record<string, unknown>>>(entity: Pick<EntityLike<any, any, Row>, "ui" | "relationships">, row: Row, key: string, getCount?: (relKey: string, row: Row) => number | undefined) => string | number | Date | null | undefined;
/** Infers the `RecordQuery` value type (`"string" | "number" | "date"`) honoring `sortBy`. */
export declare const resolveColumnValueType: (entity: Pick<EntityLike<any, any, any>, "ui" | "relationships">, key: string) => "string" | "number" | "date";
/**
 * Deterministically serializes an object or primitive (with sorted keys) for
 * stable component keying across parent/filter/fixed-value changes.
 */
export declare const serializeKeyPart: (value: unknown) => string;
/** Builds the searchable text for `row` using only visible fields listed in `table.search`. */
export declare const buildEntitySearchText: <Viewer, Row extends Readonly<Record<string, unknown>>>(entity: Pick<EntityLike<Viewer, any, Row>, "ui" | "relationships">, row: Row, options?: FormatEntityValueOptions & {
    readonly viewer?: Viewer;
}) => string;
/** Default audience matcher: permits everything when an app does not supply its own matcher. */
export declare const defaultAudienceMatcher: (_viewer: unknown, _audience: readonly string[]) => boolean;
/** Checks whether a field hint is visible to `viewer` (and optional `row`). */
export declare const isFieldVisibleToViewer: <Viewer, Row>(hint: Pick<EntityFieldHint<Viewer, Row>, "visible"> | undefined, viewer: Viewer | undefined, row?: Row) => boolean;
/** Checks whether an entity's audience includes `viewer`. */
export declare const isEntityInAudience: <Viewer>(entity: Pick<EntityLike<Viewer, any, any>, "access">, viewer: Viewer | undefined, matchesAudience?: AudienceMatcher<Viewer>) => boolean;
/** Checks whether a plain navigation node's audience includes `viewer`. */
export declare const isNodeInAudience: <Viewer>(node: Pick<NodeLike<Viewer, any, any>, "audience">, viewer: Viewer | undefined, matchesAudience?: AudienceMatcher<Viewer>) => boolean;
/** Checks both audience and row-level `access.read` for a viewer. */
export declare const isRowReadableByViewer: <Viewer, Row extends Readonly<Record<string, unknown>>>(entity: Pick<EntityLike<Viewer, any, Row>, "access">, viewer: Viewer | undefined, row: Row, matchesAudience?: AudienceMatcher<Viewer>) => boolean;
/**
 * Derives the shared navigation list (used by `menu` and `commands`) across both
 * entities and plain `NodeDefinition` entries, filtered by `matchesAudience`.
 */
export declare const deriveNavigationItems: <Viewer, Ref extends string>({ entities, nodes, viewer, matchesAudience, }: {
    entities: readonly EntityLike<Viewer, Ref, any>[];
    nodes: readonly NodeLike<Viewer, Ref, any>[];
    viewer: Viewer | undefined;
    matchesAudience?: AudienceMatcher<Viewer>;
}) => NavigationItem<Ref>[];
/**
 * Saved-ID retry guard controller for `Form` create submissions with `afterSave`.
 * If `create` succeeds and `afterSave` throws, retrying NEVER calls `create` a
 * second time; optional `onRetryExisting` can sync edits via `update` before
 * re-running unfinished `afterSave` steps.
 */
export declare const createAfterSaveGuard: <Row>() => {
    getSavedRow: () => Row | null;
    reset: () => void;
    run: ({ create, onRetryExisting, steps, }: {
        create: () => Promise<Row>;
        onRetryExisting?: (existing: Row) => Promise<Row>;
        steps: readonly {
            id: string;
            fn: (row: Row) => void | Promise<void>;
        }[];
    }) => Promise<Row>;
};
