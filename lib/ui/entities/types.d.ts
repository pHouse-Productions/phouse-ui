import type { ComponentType } from "react";
import type { Command } from "../components/commandModel.js";
import type { IconComponent } from "../components/icon.js";
import type { RecordAction } from "../components/recordActionModel.js";
import type { RecordFormProps } from "../components/RecordForm.js";
import type { RecordFormDraft, RecordFormFieldRenderProps, RecordFormMode } from "../components/recordFormModel.js";
import type { GridColumns } from "../components/ResponsiveGrid.js";
import type { SelectOption } from "../components/selectOptions.js";
import type { SideMenuItem } from "../components/sideMenuModel.js";
import type { TableDisplayStorage } from "../hooks/useTableDisplay.js";
import type { CountQueryOptions, Criteria, Crumb, Lookup, RecordEngine, RecordLinkProps, RecordQueryOptions, RelationshipListProps, RelationshipPageProps, Row as RecordRow, ScopedListProps } from "../records/index.js";
import type { AudienceMatcher, EntityLike, EntityQuery, EntityRelationship, EntityRouter, EntitySource, NodeLike } from "./core/index.js";
/** Props passed to level (a) `cell`, `mobileCell`, and `detail` components. */
export type EntityFieldCellProps<Row, Viewer = unknown> = {
    readonly row: Row;
    readonly value: unknown;
    readonly viewer: Viewer | undefined;
};
/** Escape-hatch level (a): per-field cell, detail, and form editor overrides. */
export type EntityFieldBinding<Row, Viewer = unknown> = {
    /** Custom cell component for table rows (and mobile cards unless `mobileCell` is set). */
    readonly cell?: ComponentType<EntityFieldCellProps<Row, Viewer>>;
    /** Optional custom mobile card component. Defaults to `cell`. */
    readonly mobileCell?: ComponentType<EntityFieldCellProps<Row, Viewer>>;
    /** Custom component in `Detail` metadata views. */
    readonly detail?: ComponentType<EntityFieldCellProps<Row, Viewer>>;
    /** Custom form field control receiving `RecordFormFieldRenderProps`. */
    readonly editor?: ComponentType<RecordFormFieldRenderProps<string, Record<string, unknown>>>;
};
/** Escape-hatch level (b): inline or page panel attached to a record's detail/hub. */
export type EntityPanel<Row, Viewer = unknown> = {
    readonly key: string;
    readonly title: string;
    readonly group?: string;
    readonly icon?: string | IconComponent;
    /** Defaults to `"inline"` inside `Detail`; `"page"` appears in `Hub` and `RelatedPage`. */
    readonly placement?: "inline" | "page";
    visible?(row: Row, viewer: Viewer | undefined): boolean;
    readonly Component: ComponentType<{
        row: Row;
        viewer: Viewer | undefined;
    }>;
};
/** Props passed to a list summary component (level (b)). Receives the filtered rows. */
export type EntitySummaryProps<Row, Viewer = unknown> = {
    readonly rows: readonly Row[];
    readonly allRows: readonly Row[];
    readonly viewer: Viewer | undefined;
    readonly query: EntityQuery;
};
/** Props passed to an alternate list view (level (b)), e.g. a board over the same `EntitySource`. */
export type EntityViewProps<Row, Viewer = unknown> = {
    readonly query: EntityQuery;
    readonly rows: readonly Row[];
    readonly loading: boolean;
    readonly error?: Error | string | null;
    readonly viewer: Viewer | undefined;
    readonly onSelectRow?: (row: Row) => void;
    readonly onCreate?: () => void;
};
/** Alternate list view registered via `bindEntityUi(..., { views })` (level (b)). */
export type EntityViewSpec<Row, Viewer = unknown> = {
    readonly title: string;
    readonly icon?: string | IconComponent;
    readonly Component: ComponentType<EntityViewProps<Row, Viewer>>;
};
/** Props passed to `bindings.form.Extra` (level (b)). */
export type EntityFormExtraProps<Row, Viewer = unknown> = {
    readonly mode: RecordFormMode;
    readonly row?: Row;
    readonly draft: RecordFormDraft<Record<string, unknown>>;
    readonly viewer: Viewer | undefined;
    /**
     * Registers an async post-save step (such as uploading a receipt).
     * If `afterSave` throws, retrying NEVER saves the same values a second time
     * (sends changed fields via `update` when available, then retries `afterSave`).
     */
    readonly registerAfterSave: (fn: ((row: Row) => void | Promise<void>) | null) => void;
    /** Optionally blocks submission with a status note (e.g. while uploading). */
    readonly setWaitingFor?: (reason: string | undefined) => void;
    /**
     * Marks the form as changed for something outside its fields, such as a picked
     * file. Goes back to false after a save, a reset, or a switch to another record.
     */
    readonly setExtraDirty: (dirty: boolean) => void;
    /**
     * The record was saved, but `afterSave` failed. Stays true until a retry
     * succeeds, also when the person edits fields or removes the file first.
     */
    readonly afterSavePending: boolean;
    /** The record as saved, while `afterSavePending`. */
    readonly savedRow?: Row;
    /** Resets the form draft and clears any pending post-save retry state. */
    readonly reset?: () => void;
};
/** Props passed to `bindings.form.Footer` (level (b)). */
export type EntityFormFooterProps<Row, Viewer = unknown> = {
    readonly mode: RecordFormMode;
    readonly row?: Row;
    readonly draft: RecordFormDraft<Record<string, unknown>>;
    readonly viewer: Viewer | undefined;
};
export type EntityFormBinding<Row, Viewer = unknown> = {
    readonly Extra?: ComponentType<EntityFormExtraProps<Row, Viewer>>;
    readonly Footer?: ComponentType<EntityFormFooterProps<Row, Viewer>>;
    /** Declarative post-save hook protected by the saved-ID retry guard. */
    readonly afterSave?: (row: Row, context: {
        readonly mode: RecordFormMode;
    }) => void | Promise<void>;
};
export type ColumnCountResolver<Viewer, Ref extends string> = (args: {
    readonly ref: Ref;
    readonly relationships: readonly EntityRelationship<Viewer, any>[];
    readonly rows: readonly Record<string, unknown>[];
}) => Readonly<Record<string, ReadonlyMap<string, number> | Readonly<Record<string, number>>>> | undefined;
/**
 * All 4 escape-hatch bindings accepted by `bindEntityUi(entity, bindings)`:
 * - (a) per-field `cell`, `detail`, `editor`
 * - (b) `panels`, `summary`/`summaries`, `actions`, alternate `views`, whole
 *   `List`/`Detail`/`Form` overrides, `form: { Extra, Footer, afterSave }`
 * - (c) custom `create`/`update`/`remove` or custom `source`
 */
export type EntityUiBindings<Viewer = unknown, Row extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>, Create = Record<string, unknown>, Update = Partial<Create>> = {
    /** Level (a): per-field cell, detail, and editor overrides keyed by field name. */
    readonly fields?: Readonly<Record<string, EntityFieldBinding<Row, Viewer> | undefined>>;
    /** Level (a): custom format renderers keyed by `{ as: "custom", id }` id. */
    readonly customFormats?: Readonly<Record<string, EntityFieldBinding<Row, Viewer> | undefined>>;
    /** Level (b): inline or page panels shown on `Detail` / `Hub`. */
    readonly panels?: readonly EntityPanel<Row, Viewer>[];
    /** Level (b): single summary component rendered above the list with filtered rows. */
    readonly summary?: ComponentType<EntitySummaryProps<Row, Viewer>>;
    /** Level (b): summary components keyed by `entity.ui.table.summary`. */
    readonly summaries?: Readonly<Record<string, ComponentType<EntitySummaryProps<Row, Viewer>>>>;
    /** Level (b): custom `RecordAction[]` shown on `Detail`. */
    readonly actions?: (context: {
        readonly row: Row;
        readonly viewer: Viewer | undefined;
    }) => readonly RecordAction[];
    /** Level (b): alternate list views (e.g. `{ board: { title, Component } }`). */
    readonly views?: Readonly<Record<string, EntityViewSpec<Row, Viewer>>>;
    /** Level (b): form `Extra`, `Footer`, and `afterSave` hooks. */
    readonly form?: EntityFormBinding<Row, Viewer>;
    /** Level (b): custom relationship child views keyed by relationship key. */
    readonly relationshipViews?: Readonly<Record<string, ComponentType<ScopedListProps<any>>>>;
    /** Level (b): replaces the entire generated `List`. */
    readonly List?: ComponentType<EntityListProps<any>>;
    /** Level (b): replaces the entire generated `Detail`. */
    readonly Detail?: ComponentType<EntityDetailProps<any>>;
    /** Level (b): replaces the entire generated `Form`. */
    readonly Form?: ComponentType<EntityFormProps<any>>;
    /** Level (c): overrides `source.mutate.create`. */
    readonly create?: (input: Create) => Promise<Row>;
    /** Level (c): overrides `source.mutate.update`. */
    readonly update?: (id: string, patch: Update) => Promise<Row>;
    /** Level (c): overrides `source.mutate.remove`. */
    readonly remove?: (ids: readonly string[]) => Promise<void>;
    /** Level (c): overrides the `EntitySource` for this entity alone. */
    readonly source?: EntitySource<Row, Create, Update>;
    /** Optional batch `<rel>.count` resolver override for this entity's table. */
    readonly useColumnCounts?: ColumnCountResolver<Viewer, any>;
    /** Optional default criteria merged into relationship counts and scoped pages. */
    readonly defaultCriteria?: Criteria;
    /** Optional scope check for `phouse-ui/records` breadcrumb `via` validation. */
    readonly inScope?: (row: Row, where: Criteria) => boolean;
    /** Optional breadcrumb parent resolver for `phouse-ui/records`. */
    readonly parent?: (row: Row) => {
        readonly ref: string;
        readonly id: string;
        readonly rel: string;
    } | undefined;
};
export declare const BOUND_ENTITY_SYMBOL: unique symbol;
/** Return value of `bindEntityUi(entity, bindings)`. */
export type BoundEntityUi<Viewer = unknown, Ref extends string = string, Row extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>, Create = any, Update = any, List = any> = {
    readonly [BOUND_ENTITY_SYMBOL]: true;
    readonly entity: EntityLike<Viewer, Ref, Row, Create, Update, List>;
    readonly bindings: EntityUiBindings<Viewer, Row, Create, Update>;
};
/** Either a `bindEntityUi(...)` result or a plain `EntityLike` definition. */
export type EntityRegistryEntry<Viewer, Ref extends string> = BoundEntityUi<Viewer, Ref, any, any, any, any> | EntityLike<Viewer, Ref, any, any, any, any>;
/** Optional UI hookups for a level (d) plain `NodeLike` entry. */
export type BoundNodeUi<Viewer, Ref extends string, Row = any> = {
    readonly node: NodeLike<Viewer, Ref, Row>;
    readonly List?: ComponentType<ScopedListProps<any> & {
        readonly ref_: Ref;
    }>;
    readonly inScope?: (row: Row, where: Criteria) => boolean;
    readonly defaultCriteria?: Criteria;
};
/** Either a plain `NodeLike` (level (d)) or a `BoundNodeUi`. */
export type NodeRegistryEntry<Viewer, Ref extends string> = NodeLike<Viewer, Ref, any> | BoundNodeUi<Viewer, Ref, any>;
export type EntityListProps<Ref extends string = string> = {
    readonly of: Ref;
    readonly query?: EntityQuery;
    readonly scoped?: ScopedListProps<any>;
    readonly view?: string;
    readonly defaultView?: string;
    readonly onViewChange?: (view: string) => void;
    readonly onRowPress?: (row: any) => void;
    readonly onCreate?: () => void;
    readonly hideHeader?: boolean;
    readonly title?: string;
    readonly storageKey?: string;
};
export type EntityDetailProps<Ref extends string = string> = {
    readonly of: Ref;
    readonly id: string;
    readonly onBack?: () => void;
    readonly onClose?: () => void;
    readonly onEdit?: (row: any) => void;
    readonly onDeleted?: () => void;
    readonly hideBreadcrumbs?: boolean;
    readonly hideHub?: boolean;
};
export type EntityFormProps<Ref extends string = string> = {
    readonly of: Ref;
    readonly mode?: RecordFormMode;
    readonly row?: any;
    readonly initialValues?: Record<string, unknown>;
    /** Locked parent values applied last via `buildCreatePayload` so they always win. */
    readonly fixed?: Record<string, unknown>;
    readonly onSaved?: (row: any) => void;
    readonly onCancel?: () => void;
    readonly submitLabel?: string;
    readonly cancelLabel?: string;
    readonly columns?: GridColumns;
    readonly renderLayout?: RecordFormProps<any>["renderLayout"];
    readonly onDirtyChange?: RecordFormProps<any>["onDirtyChange"];
    readonly pinnedFooter?: boolean;
    readonly scrollEnabled?: boolean;
};
/** Props for `entities.RecordLink`. Accepts an optional `row` so custom `record.path` functions resolve identically to list rows. */
export type EntityRecordLinkProps<Ref extends string = string> = RecordLinkProps<Ref> & {
    readonly row?: Record<string, unknown>;
};
export type EntityUiConfig<Viewer, Ref extends string> = {
    /** Registered entities (bound with `bindEntityUi` or plain `defineEntity` outputs). */
    readonly entities: Readonly<Partial<Record<Ref, EntityRegistryEntry<Viewer, Ref>>>>;
    /** Level (d): plain `NodeDefinition` entries sharing navigation, breadcrumbs, and links. */
    readonly nodes?: Readonly<Partial<Record<Ref, NodeRegistryEntry<Viewer, Ref>>>>;
    /** Returns the `EntitySource` backing `ref` (remote or local). */
    readonly source: (ref: Ref) => EntitySource<any, any, any>;
    readonly useViewer: () => Viewer | undefined;
    readonly router: EntityRouter;
    /** Maps icon string names from contracts (e.g. `"building-2"`) to Lucide components. */
    readonly icons?: Readonly<Record<string, IconComponent>>;
    /** Storage adapter passed to `useTableDisplay`. */
    readonly storage?: TableDisplayStorage;
    /**
     * Matches `viewer` against an entity or node's `audience` list.
     * Shared code never reads `viewer.role` directly.
     */
    readonly matchesAudience?: AudienceMatcher<Viewer>;
    /**
     * Turns what a save, `afterSave` or delete threw into words for people. Without
     * it, or without an answer, generated forms and dialogs show a general message.
     */
    readonly formatError?: (error: unknown) => string | undefined;
    /** Optional batch `<rel>.count` column resolver (single call per list, never N+1). */
    readonly useColumnCounts?: ColumnCountResolver<Viewer, Ref>;
    /**
     * Recommended top-level batch hook returning a synchronous `(targetRef, id) => label`
     * lookup for `{ as: "ref", to }` values in tables, search, and details.
     */
    readonly useRefLabels?: (args: {
        readonly ref: Ref;
        readonly rows: readonly Record<string, unknown>[];
    }) => (targetRef: Ref, id: string) => string | undefined;
    /**
     * Optional per-cell React hook for resolving a single `{ as: "ref", to }` label.
     * Always called inside a dedicated cell component (never inside callbacks).
     */
    readonly useRefLabel?: (ref: Ref, id: string | undefined) => string | undefined;
    /** Optional options hook for `{ as: "ref", to }` form pickers. */
    readonly useRefOptions?: (ref: Ref) => readonly SelectOption[] | undefined;
    /** Optional custom React Query options for `phouse-ui/records` single-row reads. */
    readonly recordQuery?: (ref: Ref, id: string) => RecordQueryOptions;
    /** Optional custom React Query options for `phouse-ui/records` relationship counts. */
    readonly countQuery?: (ref: Ref, criteria: Criteria) => CountQueryOptions;
    /** Optional lookup hook forwarded to `createRecordEngine`. */
    readonly useLookup?: (rows: readonly RecordRow[]) => {
        readonly lookup: Lookup<Ref>;
        readonly pending: boolean;
    };
    /** Optional ID validator forwarded to `createRecordEngine`. */
    readonly isValidId?: (ref: Ref, id: string) => boolean;
    /** Optional extra route param keys stripped from carried list query strings. */
    readonly scopedParamKeys?: readonly string[];
    /** Optional breadcrumb trail trimmer forwarded to `createRecordEngine`. */
    readonly trimTrail?: (crumbs: Crumb[], viewer: Viewer | undefined) => Crumb[];
};
export type EntityUi<Viewer, Ref extends string> = {
    readonly List: ComponentType<EntityListProps<Ref>>;
    readonly Detail: ComponentType<EntityDetailProps<Ref>>;
    readonly Form: ComponentType<EntityFormProps<Ref>>;
    readonly Hub: ComponentType<RelationshipListProps<Ref>>;
    readonly RelatedPage: ComponentType<RelationshipPageProps<Ref>>;
    readonly RecordLink: ComponentType<EntityRecordLinkProps<Ref>>;
    /** Builds `SideMenuItem[]` for every entity and node visible to `viewer`. */
    readonly menu: (viewer: Viewer | undefined) => SideMenuItem[];
    /** Builds `Command[]` for `CommandPalette` across every entity and node visible to `viewer`. */
    readonly commands: (viewer: Viewer | undefined) => Command[];
    /** Underlying `phouse-ui/records` engine shared by `Hub`, `RelatedPage`, `RecordLink`, and breadcrumbs. */
    readonly engine: RecordEngine<Ref>;
};
