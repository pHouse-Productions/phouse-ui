/** Status tones accepted by enum badges in entity contracts. */
export type EntityTone = "neutral" | "accent" | "success" | "warning" | "danger";
/** Draft values held while editing a form (including form-only fields). */
export type EntityDraft = Readonly<Record<string, unknown>>;
/** Issue shape shared by Zod 3 and Zod 4. */
export type EntitySchemaIssue = {
    readonly path: readonly PropertyKey[];
    readonly message: string;
};
/**
 * Structural schema contract satisfied by Zod 3 and Zod 4 schemas (including
 * `z.ZodType`, `z.object(...)`, and `.refine(...)`) without importing Zod.
 */
export type EntitySchemaLike<Input = any, Output = any> = {
    readonly _input: Input;
    readonly _output: Output;
    safeParse(value: unknown, params?: any): {
        readonly success: true;
        readonly data: Output;
    } | {
        readonly success: false;
        readonly error: {
            readonly issues: readonly EntitySchemaIssue[];
        };
    };
};
/** Structural object schema contract satisfied by Zod 3 and Zod 4 `z.object(...)` / `.refine(...)`. */
export type EntityObjectSchemaLike<Input = any, Output = any> = (EntitySchemaLike<Input, Output> & {
    readonly shape: Readonly<Record<string, {
        safeParse(value: unknown): {
            readonly success: boolean;
        };
    }>>;
}) | (EntitySchemaLike<Input, Output> & {
    innerType(): EntityObjectSchemaLike<Input, Output>;
});
export type EntitySchemaInput<S extends EntitySchemaLike> = S["_input"];
export type EntitySchemaOutput<S extends EntitySchemaLike> = S["_output"];
export type EntitySyncTier = "local" | "server-paged" | "on-demand";
/** Display and parsing format for an entity field or computed value. */
export type EntityFormat = {
    readonly as: "text" | "multiline" | "markdown" | "number" | "percent" | "date" | "datetime" | "email" | "url" | "boolean" | "color";
}
/** `currency` is either a currency code (e.g. `"CAD"`) or the row field holding one. */
 | {
    readonly as: "money";
    readonly currency: string;
} | {
    readonly as: "enum";
    readonly labels: Readonly<Record<string, string>>;
    readonly tones?: Readonly<Record<string, EntityTone>>;
}
/** References another entity or navigation node by `ref`. */
 | {
    readonly as: "ref";
    readonly to: string;
    readonly empty?: string;
}
/** Rendered by an app-bound component for this custom id. */
 | {
    readonly as: "custom";
    readonly id: string;
};
export type EntityWidget = "text" | "textarea" | "select" | "combobox" | "switch" | "date" | "money" | "number" | "custom";
export type EntityFieldHint<Viewer = unknown, Row = Record<string, unknown>> = {
    readonly label: string;
    readonly help?: string;
    readonly placeholder?: string;
    readonly format?: EntityFormat;
    readonly widget?: EntityWidget;
    readonly width?: "half" | "full";
    /** Another field or computed key to sort by instead of this column's own value. */
    readonly sortBy?: string;
    readonly readOnly?: boolean | "on-edit";
    readonly when?: (draft: EntityDraft) => boolean;
    readonly note?: (draft: EntityDraft) => string | undefined;
    visible?(viewer: Viewer, row?: Row): boolean;
};
export type EntityRelationship<Viewer = unknown, Row = Record<string, unknown>> = {
    readonly key: string;
    readonly title: string;
    readonly to: string;
    readonly foreignKey: string;
    readonly onDelete: "cascade" | "set-null" | "restrict";
    readonly filter: string;
    readonly group?: string;
    visible?(viewer: Viewer, row: Row): boolean;
    canCreate?(viewer: Viewer, row: Row): boolean;
    readonly count?: false;
};
export type EntityAccessLike<Viewer = unknown, Row = Record<string, unknown>> = {
    readonly audience: readonly string[];
    read?(viewer: Viewer, row: Row): boolean;
    create(viewer: Viewer): boolean;
    update(viewer: Viewer, row: Row, fields?: readonly string[]): boolean;
    remove(viewer: Viewer, row: Row): boolean;
};
export type EntitySyncLike = {
    readonly tier: EntitySyncTier;
    readonly partition?: string;
    readonly offline?: "queue" | "online";
    readonly version: number;
};
export type EntityFormSectionLike = {
    readonly title?: string;
    readonly fields: readonly string[];
    readonly collapsed?: boolean;
};
export type EntityFormLike<Viewer = unknown, Row = Record<string, unknown>> = {
    readonly schema?: EntitySchemaLike;
    readonly fields?: Readonly<Record<string, EntityFieldHint<Viewer, Row>>>;
    toDraft?(row: Row): Record<string, unknown>;
    /**
     * Accepts `(values: FormOutput) => Partial<CreateInput>` as well as
     * `(values: never) => Partial<CreateInput>` without casts.
     */
    readonly toInput?: (values: never) => Readonly<Record<string, unknown>>;
    readonly defaults?: () => Record<string, unknown>;
    readonly sections: readonly EntityFormSectionLike[];
};
export type EntityTableMobileSlots = {
    readonly title: string;
    readonly subtitle?: string;
    readonly badge?: string;
    readonly value?: string;
    readonly meta?: readonly string[];
};
export type EntityTableLike = {
    readonly columns: readonly string[];
    readonly hidden?: readonly string[];
    readonly mobile: EntityTableMobileSlots;
    readonly search: readonly string[];
    readonly facets?: readonly string[];
    readonly sort: {
        readonly key: string;
        readonly direction: "asc" | "desc";
    };
    readonly summary?: string;
};
export type EntityDetailSectionLike = {
    readonly title?: string;
    readonly fields: readonly string[];
};
export type EntityDetailLike = {
    readonly subtitle?: string;
    readonly badge?: string;
    readonly sections: readonly EntityDetailSectionLike[];
};
export type EntityComputedLike<Row = Record<string, unknown>> = {
    readonly label: string;
    readonly format?: EntityFormat;
    value(row: Row): unknown;
};
export type EntityUiLike<Viewer = unknown, Row = Record<string, unknown>> = {
    readonly fields: Readonly<Record<string, EntityFieldHint<Viewer, Row> | undefined>>;
    readonly computed?: Readonly<Record<string, EntityComputedLike<Row>>>;
    readonly form?: EntityFormLike<Viewer, Row>;
    readonly table: EntityTableLike;
    readonly detail?: EntityDetailLike;
    readonly copy?: {
        readonly empty?: string;
        readonly deleteWarning?: string;
    };
};
/**
 * Navigation node contract (escape-hatch level (d)): features without `ui` or
 * `schemas` register a plain node to share `menu`, `commands`, `RecordLink`,
 * breadcrumbs, and relationship targets.
 */
export type NodeLike<_Viewer = unknown, Ref extends string = string, Row = any> = {
    readonly ref: Ref;
    readonly title: string;
    readonly path: `/${string}`;
    readonly icon?: string;
    readonly audience: readonly string[];
    readonly keywords?: readonly string[];
    readonly record?: {
        heading(row: Row): string;
        path?(row: Row): `/${string}`;
        readonly query?: string;
    };
};
/**
 * Pure structural entity contract accepted by `phouse-ui/entities`.
 * App contracts produced by `defineEntity` pass directly with zero casts.
 */
export type EntityLike<Viewer = unknown, Ref extends string = string, Row extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>, Create = any, Update = any, List = any> = {
    readonly ref: Ref;
    readonly noun: {
        readonly singular: string;
        readonly plural: string;
    };
    readonly path: `/${string}`;
    readonly title?: string;
    readonly icon?: string;
    readonly audience?: readonly string[];
    readonly keywords?: readonly string[];
    readonly schemas: {
        readonly row: EntityObjectSchemaLike<any, Row>;
        readonly create: EntityObjectSchemaLike<Create, any>;
        readonly update: EntityObjectSchemaLike<Update, any>;
        readonly list: EntityObjectSchemaLike<List, any>;
    };
    readonly key: {
        readonly fields: readonly [string, ...string[]];
        encode?(row: Row): string;
    };
    keyOf?(row: Row): string;
    heading(row: Row): string;
    readonly record?: {
        heading(row: Row): string;
        path?(row: Row): `/${string}`;
        readonly query?: string;
    };
    readonly relationships?: readonly EntityRelationship<Viewer, Row>[];
    readonly access: EntityAccessLike<Viewer, Row>;
    readonly sync?: EntitySyncLike;
    readonly ui: EntityUiLike<Viewer, Row>;
};
export type EntityRefOf<E> = E extends {
    readonly ref: infer Ref extends string;
} ? Ref : string;
export type EntityViewerOf<E> = E extends {
    readonly access: {
        create(viewer: infer V): boolean;
    };
} ? V : unknown;
export type EntityRowOf<E> = E extends EntityLike<any, any, infer R, any, any, any> ? R : Record<string, unknown>;
export type EntityCreateOf<E> = E extends EntityLike<any, any, any, infer C, any, any> ? C : Record<string, unknown>;
export type EntityUpdateOf<E> = E extends EntityLike<any, any, any, any, infer U, any> ? U : Record<string, unknown>;
export type EntityQuery = Readonly<Record<string, unknown>>;
/** Reactive state returned by `EntitySource` read hooks. */
export type SourceState<T> = {
    readonly data: T;
    readonly loading: boolean;
    readonly error?: Error | string | null;
    readonly refetch?: () => void;
};
/**
 * The shared data seam between generated screens, custom views, and remote or
 * local stores. Screens cannot tell which backing implementation they have.
 */
export interface EntitySource<Row extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>, Create = Record<string, unknown>, Update = Partial<Create>> {
    useRow(id: string | undefined): SourceState<Row | null>;
    useRows(query?: EntityQuery): SourceState<readonly Row[]>;
    useCount(query?: EntityQuery): SourceState<number>;
    readonly mutate: {
        create(input: Create): Promise<Row>;
        update(id: string, patch: Update): Promise<Row>;
        remove(ids: readonly string[]): Promise<void>;
    };
    /** Optional synchronous or async row reader used to bridge `phouse-ui/records`. */
    getRow?(id: string): Row | null | Promise<Row | null>;
    /** Optional synchronous or async count reader used to bridge `phouse-ui/records`. */
    getCount?(query?: EntityQuery): number | Promise<number>;
}
/** Router interface shared with `phouse-ui/records`. */
export interface EntityRouter {
    push(href: string): void;
    replace(href: string): void;
    back(): void;
    canGoBack(): boolean;
    navigateUp?(href: string): void;
    useParams(): Record<string, string | undefined>;
}
/** Pure navigation entry derived from either an entity or a plain node. */
export type NavigationItem<Ref extends string = string> = {
    readonly ref: Ref;
    readonly title: string;
    readonly path: `/${string}`;
    readonly icon?: string;
    readonly keywords?: readonly string[];
    readonly kind: "entity" | "node";
};
/** Checks whether `viewer` may access an entity or node with `audience`. */
export type AudienceMatcher<Viewer> = (viewer: Viewer | undefined, audience: readonly string[]) => boolean;
