import type { Crumb, Lookup, ParentLink, RecordNode, Row } from "./types.js";
/** Maximum number of parent levels walked upward when assembling breadcrumbs. */
export declare const MAX_BREADCRUMB_PARENTS = 3;
/** Formats a parent relationship link for `?via=<route>.<id>.<rel>`. */
export declare const formatVia: <Ref extends string>(node: Pick<RecordNode<any, any, Ref, any, any, any, any>, "path">, id: string, rel: string) => string;
export type ParseViaOptions<Ref extends string> = {
    refOfPath: (path: string) => Ref | undefined;
    isValidId: (ref: Ref, id: string) => boolean;
};
/**
 * Parses `?via=<route>.<id>.<rel>`.
 * Rejects malformed tokens, unknown routes, invalid slugs, and IDs rejected by `isValidId`.
 */
export declare const parseVia: <Ref extends string>(via: unknown, { refOfPath, isValidId }: ParseViaOptions<Ref>) => ParentLink<Ref> | undefined;
export type BuildBreadcrumbsInput<Viewer, Ref extends string, L extends Lookup<Ref> = Lookup<Ref>> = {
    node: RecordNode<any, Viewer, Ref, L, any, any, any>;
    row: Row | undefined;
    /** Includes the record itself as the final crumb (used for child pages under it). */
    includeSelf?: boolean;
    /** Parsed `?via=` parent link; wins over `node.parent(row)` only when visible and in scope. */
    via?: ParentLink<Ref>;
    /** Carried list query string (e.g. `"?status=open"`). */
    query?: string;
    viewer: Viewer | undefined;
    lookup: L;
    nodeOf: (ref: Ref) => RecordNode<any, Viewer, Ref, L, any, any, any> | undefined;
    /**
     * Returns a loaded parent row, `null` when missing or inaccessible, or `undefined`
     * while still loading.
     */
    find: (ref: Ref, id: string) => Row | null | undefined;
    /** Optional app hook to trim leading crumbs (e.g. single-company shortcut). */
    trimTrail?: (crumbs: Crumb[], viewer: Viewer | undefined) => Crumb[];
};
export type BuildBreadcrumbsResult<Ref extends string> = {
    crumbs: Crumb[];
    /** Next unloaded parent to fetch when walking upward hit `undefined`. */
    missing?: ParentLink<Ref>;
};
/**
 * Builds the breadcrumb trail above a record or one of its child pages.
 * - Walks up to `MAX_BREADCRUMB_PARENTS` (3) parents.
 * - Guards against cycles (self-links or loops).
 * - Ignores stale, forged, hidden, or out-of-scope `via` links.
 * - Preserves attached properties/methods from `lookup` when resolving headings and scopes.
 * - Supports optional `trimTrail` app customization.
 */
export declare const buildBreadcrumbs: <Viewer, Ref extends string, L extends Lookup<Ref> = Lookup<Ref>>({ node, row, includeSelf, via, query, viewer, lookup, nodeOf, find, trimTrail, }: BuildBreadcrumbsInput<Viewer, Ref, L>) => BuildBreadcrumbsResult<Ref>;
/** Collapses middle crumbs (nearest the top first) until the trail fits `width`. First and last always stay. */
export declare const fitBreadcrumbs: (crumbs: readonly Crumb[], width: number) => Crumb[];
