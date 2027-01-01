import type { EntityComputedLike, EntityFieldHint, EntityFormat, EntityLike, EntityRelationship, EntityTone } from "./types.js";
export declare const EMPTY_VALUE = "\u2013";
/** Capitalizes the first character of a word or phrase. */
export declare const capitalize: (value: string) => string;
/** Extracts the string key of `row`, supporting composite keys via `keyOf` or `key.encode`. */
export declare const getEntityKey: <Row extends Readonly<Record<string, unknown>>>(entity: Pick<EntityLike<any, any, Row>, "key" | "keyOf">, row: Row) => string;
/** Human-readable plural title for an entity. */
export declare const getEntityTitle: (entity: Pick<EntityLike<any, any, any>, "title" | "noun">) => string;
/**
 * Resolves the canonical href for a single entity or plain node record.
 * Shared by `List` rows and `RecordLink` so custom `record.path` declarations
 * produce identical URLs everywhere.
 */
export declare const resolveNodeRecordHref: <Row = Record<string, unknown>>(node: {
    readonly path: `/${string}`;
    readonly record?: {
        path?(row: Row): `/${string}`;
    };
}, id: string, row?: Row, query?: string) => string;
/** Canonical detail path for a single entity row. */
export declare const getEntityRecordPath: <Row extends Readonly<Record<string, unknown>>>(entity: Pick<EntityLike<any, any, Row>, "path" | "key" | "keyOf" | "record">, row: Row) => `/${string}`;
/** Parses `"<relationship>.count"` column keys, returning the relationship key or `undefined`. */
export declare const parseRelationshipCountColumn: (columnKey: string) => string | undefined;
/** Reads a field or computed value from `row`. */
export declare const readEntityValue: <Row extends Readonly<Record<string, unknown>>>(entity: Pick<EntityLike<any, any, Row>, "ui">, row: Row, key: string) => unknown;
export type ResolvedFieldMeta<Viewer, Row> = {
    readonly key: string;
    readonly label: string;
    readonly format?: EntityFormat;
    readonly hint?: EntityFieldHint<Viewer, Row>;
    readonly computed?: EntityComputedLike<Row>;
    readonly relationship?: EntityRelationship<Viewer, Row>;
};
/** Looks up display metadata for any field, computed value, or `<relationship>.count` key. */
export declare const resolveFieldMeta: <Viewer, Row extends Readonly<Record<string, unknown>>>(entity: Pick<EntityLike<Viewer, any, Row>, "ui" | "relationships">, key: string) => ResolvedFieldMeta<Viewer, Row>;
/** Formats integer cents into a grouped decimal string such as `1,250.50` or `-12.50`. */
export declare const formatMoneyCents: (cents: number, currencyCode?: string) => string;
/** Resolves the effective currency code for a `{ as: "money", currency }` format. */
export declare const resolveCurrencyCode: (currency: string, row?: Readonly<Record<string, unknown>>) => string;
/** Returns the badge tone configured for an enum value, if any. */
export declare const getEnumTone: (value: unknown, format: EntityFormat | undefined) => EntityTone | undefined;
export type FormatEntityValueOptions = {
    /** Optional resolver turning a referenced `(ref, id)` into a display heading. */
    resolveRefLabel?: (ref: string, id: string) => string | undefined;
};
/** Formats any entity value according to its `EntityFormat` declaration. */
export declare const formatEntityValue: (value: unknown, format: EntityFormat | undefined, row?: Readonly<Record<string, unknown>>, options?: FormatEntityValueOptions) => string;
