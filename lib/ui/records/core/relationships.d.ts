import type { Criteria, Lookup, Panel, RecordNode, Relationship, Row } from "./types.js";
/** Converts a relationship or panel key to a kebab-case URL slug (e.g. `payStatements` -> `pay-statements`). */
export declare const relationshipSlug: (key: string) => string;
/** Builds the canonical detail href for a record, encoding composite or special IDs safely. */
export declare const recordHref: (node: Pick<RecordNode<any, any, any, any, any, any, any>, "path">, id: string, query?: string) => string;
/** Builds the canonical relationship or sub-view href for a parent record. */
export declare const relationshipHref: (node: Pick<RecordNode<any, any, any, any, any, any, any>, "path">, id: string, rel: string) => string;
/**
 * Merges a child node's `defaultCriteria` with a relationship's locked `where`
 * filters so hub counts and child list pages always build identical criteria
 * and share one query cache key.
 */
export declare const relationshipCriteria: (child: Pick<RecordNode<any, any, any, any, any, any, any>, "defaultCriteria">, where: Criteria) => Criteria;
/** Finds a relationship declaration by its kebab-case URL slug. */
export declare const relatedBySlug: <R extends Row, Viewer, Ref extends string, L extends Lookup<Ref>, Icon, View, PanelComponent>(node: RecordNode<R, Viewer, Ref, L, Icon, View, PanelComponent>, slug: string) => Relationship<R, Viewer, Ref, L, Icon, View> | undefined;
/** Finds a panel declaration by its kebab-case URL slug and optional placement. */
export declare const panelBySlug: <R extends Row, Viewer, Ref extends string, L extends Lookup<Ref>, Icon, View, PanelComponent>(node: RecordNode<R, Viewer, Ref, L, Icon, View, PanelComponent>, slug: string, placement?: "inline" | "page") => Panel<R, Viewer, Ref, L, Icon, PanelComponent> | undefined;
export type RelationshipScope<R extends Row = Row, Viewer = unknown, Ref extends string = string, L extends Lookup<Ref> = Lookup<Ref>, Icon = unknown, View = unknown, PanelComponent = unknown> = {
    spec: Relationship<R, Viewer, Ref, L, Icon, View>;
    child: RecordNode<any, Viewer, Ref, L, Icon, View, PanelComponent>;
    slug: string;
    where: Criteria;
    criteria: Criteria;
    fixed: Record<string, unknown>;
    initial?: Record<string, unknown>;
    canCreate?: boolean;
};
/**
 * Resolves one visible relationship scope for `row` by URL slug.
 * Returns `undefined` when the parent is hidden, the slug is unknown, or the
 * relationship is hidden from `viewer`.
 */
export declare const relationshipScope: <R extends Row, Viewer, Ref extends string, L extends Lookup<Ref> = Lookup<Ref>, Icon = unknown, View = unknown, PanelComponent = unknown>(node: RecordNode<R, Viewer, Ref, L, Icon, View, PanelComponent>, slug: string, row: R, viewer: Viewer | undefined, nodeOf: (ref: Ref) => RecordNode<any, Viewer, Ref, L, Icon, View, PanelComponent> | undefined, lookup?: L) => RelationshipScope<R, Viewer, Ref, L, Icon, View, PanelComponent> | undefined;
/** Resolves all visible relationship scopes for `row`, preserving declaration order. */
export declare const visibleRelationships: <R extends Row, Viewer, Ref extends string, L extends Lookup<Ref> = Lookup<Ref>, Icon = unknown, View = unknown, PanelComponent = unknown>(node: RecordNode<R, Viewer, Ref, L, Icon, View, PanelComponent>, row: R, viewer: Viewer | undefined, nodeOf: (ref: Ref) => RecordNode<any, Viewer, Ref, L, Icon, View, PanelComponent> | undefined, lookup?: L) => RelationshipScope<R, Viewer, Ref, L, Icon, View, PanelComponent>[];
/** Returns a record's visible panels for the given placement (`inline` or `page`). */
export declare const visiblePanels: <R extends Row, Viewer, Ref extends string, L extends Lookup<Ref> = Lookup<Ref>, Icon = unknown, View = unknown, PanelComponent = unknown>(node: RecordNode<R, Viewer, Ref, L, Icon, View, PanelComponent>, placement: "inline" | "page", row: R, viewer: Viewer | undefined, lookup?: L) => Panel<R, Viewer, Ref, L, Icon, PanelComponent>[];
export type RelationshipGroup<Scope> = {
    title: string;
    scopes: Scope[];
};
/** Groups relationships into sections in declaration order, defaulting to `"Related"`. */
export declare const groupRelationships: <Scope extends {
    spec: {
        group?: string;
    };
}>(scopes: readonly Scope[], defaultGroup?: string) => RelationshipGroup<Scope>[];
export type PanelGroup<P> = {
    title: string;
    panels: P[];
};
/** Groups page panels into sections in declaration order, defaulting to `"Insights"`. */
export declare const groupPanels: <P extends {
    group?: string;
}>(panels: readonly P[], defaultGroup?: string) => PanelGroup<P>[];
/**
 * Checks whether `row` belongs to a relationship's `where` scope.
 * Uses `child.inScope(row, where)` when declared; otherwise matches known filter
 * columns and fails closed on unknown or uncheckable criteria.
 */
export declare const isInScope: <R extends Row>(child: Pick<RecordNode<R, any, any, any, any, any, any>, "inScope">, where: Criteria, row: R) => boolean;
