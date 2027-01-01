export type Row = {
    id: string;
};
export type Criteria = Record<string, unknown>;
/** One step in a breadcrumb trail. Without `href` it stands for omitted steps. */
export type Crumb = {
    label: string;
    href?: string;
};
/** A crumb enriched with an optional press handler for SPA navigation. */
export type InteractiveCrumb = Crumb & {
    onPress?: () => void;
};
/** Points upward from a child record to one of its parent lists. */
export type ParentLink<Ref extends string = string> = {
    ref: Ref;
    id: string;
    rel: string;
};
/** Resolves a referenced record from already-loaded lookup data. */
export type Lookup<Ref extends string = string> = (ref: Ref, id: string) => Row | undefined;
/** Props passed to a child list view or app-supplied `List` component. */
export type ScopedListProps<R extends Row = Row> = {
    parent: R;
    rel: string;
    title: string;
    /** Locked relationship filters from `relationship.where(parent)`. */
    where: Criteria;
    /** Merged criteria (`relationshipCriteria(child, where)`) shared with hub counts. */
    criteria: Criteria;
    /** Locked create values from `relationship.fixed(parent)`. */
    fixed: Record<string, unknown>;
    /** Editable initial create values from `relationship.initial(parent)`. */
    initial?: Record<string, unknown>;
    /** Whether the viewer may create a child record from this relationship. */
    canCreate?: boolean;
    /** Serialized `via` token (`<route>.<id>.<rel>`) for child detail links. */
    via: string;
    breadcrumbs: readonly InteractiveCrumb[];
    back: {
        label: string;
        onPress: () => void;
    };
};
export interface Panel<R extends Row = Row, Viewer = unknown, Ref extends string = string, L extends Lookup<Ref> = Lookup<Ref>, Icon = unknown, Component = unknown> {
    key: string;
    title: string;
    group?: string;
    icon?: Icon;
    placement?: "inline" | "page";
    visible?(row: R, viewer: Viewer | undefined, lookup: L): boolean;
    Component: Component;
}
export interface Relationship<R extends Row = Row, Viewer = unknown, Ref extends string = string, L extends Lookup<Ref> = Lookup<Ref>, Icon = unknown, View = unknown> {
    key: string;
    title: string;
    /** Target record reference name, so cycles between types are harmless. */
    to: Ref;
    /** Locked filter criteria for this parent row. */
    where(row: R): Criteria;
    /** Locked values applied on create (must always win over defaults and user edits). */
    fixed?(row: R): Record<string, unknown>;
    /** Editable initial values applied on create. */
    initial?(row: R): Record<string, unknown>;
    visible?(row: R, viewer: Viewer | undefined, lookup: L): boolean;
    canCreate?(row: R, viewer: Viewer | undefined, lookup: L): boolean;
    group?: string;
    icon?: Icon;
    /** Set `false` to skip count queries for expensive or unbounded lists. */
    count?: false;
    /** Escape hatch: a custom view such as a calendar, timeline, or folder browser. */
    View?: View;
}
export interface RecordNode<R extends Row = Row, Viewer = unknown, Ref extends string = string, L extends Lookup<Ref> = Lookup<Ref>, Icon = unknown, View = unknown, PanelComponent = unknown> {
    ref: Ref;
    title: string;
    path: `/${string}`;
    icon?: Icon;
    heading(row: R, lookup: L): string;
    parent?(row: R): ParentLink<Ref> | undefined;
    /**
     * Optional record-level visibility predicate for the current viewer.
     * Evaluated before `adapter.useLookup` so hidden parents never trigger lookup queries.
     */
    visible?(row: R, viewer: Viewer | undefined): boolean;
    /** Default filters applied when a list opens; counts use them too. */
    defaultCriteria?: Criteria;
    /** Checks whether `row` still belongs to a scoped list so `via` can be validated. */
    inScope?(row: R, where: Criteria): boolean;
    related?: readonly Relationship<R, Viewer, Ref, L, Icon, View>[];
    panels?: readonly Panel<R, Viewer, Ref, L, Icon, PanelComponent>[];
}
export interface RecordRouter {
    push(href: string): void;
    replace(href: string): void;
    back(): void;
    canGoBack(): boolean;
    /** Optional upward navigation for breadcrumbs (e.g. `router.dismissTo`). Defaults to `push`. */
    navigateUp?(href: string): void;
    useParams(): Record<string, string | undefined>;
}
export interface RecordAdapter<Viewer, Ref extends string, L extends Lookup<Ref> = Lookup<Ref>, RecordQuery = unknown, CountQuery = unknown, ListComponent = unknown, Icon = unknown, View = unknown, PanelComponent = unknown> {
    useViewer(): Viewer | undefined;
    nodes: {
        [K in Ref]: RecordNode<any, Viewer, Ref, L, Icon, View, PanelComponent>;
    };
    recordQuery(ref: Ref, id: string): RecordQuery;
    countQuery(ref: Ref, criteria: Criteria): CountQuery;
    useLookup(rows: readonly Row[]): {
        lookup: L;
        pending: boolean;
    };
    router: RecordRouter;
    /** Validates record IDs, including composite IDs such as `2027-01-01_clinic1_prof1`. */
    isValidId(ref: Ref, id: string): boolean;
    /** Additional route param keys stripped from carried list query strings (beyond `id`, `rel`, `via`). */
    scopedParamKeys?: readonly string[];
    /** Optional hook to trim leading crumbs (for example, a single-company shortcut). */
    trimTrail?(crumbs: Crumb[], viewer: Viewer | undefined): Crumb[];
    /** App-owned list/table rendered for standard relationships. */
    List: ListComponent;
}
