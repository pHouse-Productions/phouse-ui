import type {
  EntityComputedLike,
  EntityFieldHint,
  EntityFormat,
  EntityLike,
  EntityRelationship,
  EntityTone,
} from "./types";

export const EMPTY_VALUE = "–";

const currencySymbols: Readonly<Record<string, string>> = {
  USD: "$",
  CAD: "$",
  AUD: "$",
  NZD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
};

/** Capitalizes the first character of a word or phrase. */
export const capitalize = (value: string): string =>
  value.length === 0 ? value : value[0]!.toUpperCase() + value.slice(1);

/** Extracts the string key of `row`, supporting composite keys via `keyOf` or `key.encode`. */
export const getEntityKey = <Row extends Readonly<Record<string, unknown>>>(
  entity: Pick<EntityLike<any, any, Row>, "key" | "keyOf">,
  row: Row,
): string => {
  if (entity.keyOf) return entity.keyOf(row);
  if (entity.key.encode) return entity.key.encode(row);
  const first = entity.key.fields[0];
  return String(row[first] ?? "");
};

/** Human-readable plural title for an entity. */
export const getEntityTitle = (
  entity: Pick<EntityLike<any, any, any>, "title" | "noun">,
): string => entity.title ?? capitalize(entity.noun.plural);

/**
 * Resolves the canonical href for a single entity or plain node record.
 * Shared by `List` rows and `RecordLink` so custom `record.path` declarations
 * produce identical URLs everywhere.
 */
export const resolveNodeRecordHref = <Row = Record<string, unknown>>(
  node: {
    readonly path: `/${string}`;
    readonly record?: { path?(row: Row): `/${string}` };
  },
  id: string,
  row?: Row,
  query = "",
): string => {
  const base =
    row !== undefined && node.record?.path
      ? node.record.path(row)
      : `${node.path}/${encodeURIComponent(id)}`;
  return `${base}${query}`;
};

/** Canonical detail path for a single entity row. */
export const getEntityRecordPath = <
  Row extends Readonly<Record<string, unknown>>,
>(
  entity: Pick<EntityLike<any, any, Row>, "path" | "key" | "keyOf" | "record">,
  row: Row,
): `/${string}` =>
  resolveNodeRecordHref(entity, getEntityKey(entity, row), row) as `/${string}`;

/** Parses `"<relationship>.count"` column keys, returning the relationship key or `undefined`. */
export const parseRelationshipCountColumn = (
  columnKey: string,
): string | undefined =>
  columnKey.endsWith(".count") && columnKey.length > ".count".length
    ? columnKey.slice(0, -".count".length)
    : undefined;

/** Reads a field or computed value from `row`. */
export const readEntityValue = <Row extends Readonly<Record<string, unknown>>>(
  entity: Pick<EntityLike<any, any, Row>, "ui">,
  row: Row,
  key: string,
): unknown => {
  const computed = entity.ui.computed?.[key];
  if (computed) return computed.value(row);
  return row[key];
};

export type ResolvedFieldMeta<Viewer, Row> = {
  readonly key: string;
  readonly label: string;
  readonly format?: EntityFormat;
  readonly hint?: EntityFieldHint<Viewer, Row>;
  readonly computed?: EntityComputedLike<Row>;
  readonly relationship?: EntityRelationship<Viewer, Row>;
};

/** Looks up display metadata for any field, computed value, or `<relationship>.count` key. */
export const resolveFieldMeta = <
  Viewer,
  Row extends Readonly<Record<string, unknown>>,
>(
  entity: Pick<EntityLike<Viewer, any, Row>, "ui" | "relationships">,
  key: string,
): ResolvedFieldMeta<Viewer, Row> => {
  const relKey = parseRelationshipCountColumn(key);
  if (relKey) {
    const relationship = entity.relationships?.find(
      (item) => item.key === relKey,
    );
    return {
      key,
      label: relationship?.title ?? capitalize(relKey),
      format: { as: "number" },
      relationship,
    };
  }
  const computed = entity.ui.computed?.[key];
  if (computed) {
    return {
      key,
      label: computed.label,
      format: computed.format,
      computed,
    };
  }
  const hint = entity.ui.fields[key] ?? entity.ui.form?.fields?.[key];
  return {
    key,
    label: hint?.label ?? capitalize(key),
    format: hint?.format,
    hint,
  };
};

/** Formats integer cents into a grouped decimal string such as `1,250.50` or `-12.50`. */
export const formatMoneyCents = (
  cents: number,
  currencyCode?: string,
): string => {
  const rounded = Math.round(cents);
  if (!Number.isSafeInteger(rounded)) return EMPTY_VALUE;
  const sign = rounded < 0 ? "-" : "";
  const digits = String(Math.abs(rounded)).padStart(3, "0");
  const whole = digits.slice(0, -2).replaceAll(/\B(?=(\d{3})+$)/g, ",");
  const formatted = `${whole}.${digits.slice(-2)}`;
  if (!currencyCode) return `${sign}$${formatted}`;
  const code = currencyCode.toUpperCase();
  const symbol = currencySymbols[code];
  return symbol
    ? `${sign}${symbol}${formatted} ${code}`
    : `${sign}${formatted} ${code}`;
};

/** Resolves the effective currency code for a `{ as: "money", currency }` format. */
export const resolveCurrencyCode = (
  currency: string,
  row?: Readonly<Record<string, unknown>>,
): string => {
  if (row && Object.hasOwn(row, currency)) {
    const fieldVal = row[currency];
    if (typeof fieldVal === "string" && fieldVal.trim() !== "") {
      return fieldVal.trim();
    }
  }
  return currency;
};

/** Returns the badge tone configured for an enum value, if any. */
export const getEnumTone = (
  value: unknown,
  format: EntityFormat | undefined,
): EntityTone | undefined => {
  if (format?.as !== "enum" || value === null || value === undefined) {
    return undefined;
  }
  return format.tones?.[String(value)];
};

export type FormatEntityValueOptions = {
  /** Optional resolver turning a referenced `(ref, id)` into a display heading. */
  resolveRefLabel?: (ref: string, id: string) => string | undefined;
};

/** Formats any entity value according to its `EntityFormat` declaration. */
export const formatEntityValue = (
  value: unknown,
  format: EntityFormat | undefined,
  row?: Readonly<Record<string, unknown>>,
  options?: FormatEntityValueOptions,
): string => {
  if (format?.as === "ref") {
    if (value === null || value === undefined || value === "") {
      return format.empty ?? EMPTY_VALUE;
    }
    const id = String(value);
    return options?.resolveRefLabel?.(format.to, id) ?? id;
  }
  if (value === null || value === undefined || value === "") {
    return EMPTY_VALUE;
  }
  if (!format) {
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    if (typeof value === "boolean") return value ? "Yes" : "No";
    return String(value);
  }
  switch (format.as) {
    case "boolean":
      return value === true ? "Yes" : "No";
    case "number":
      return typeof value === "number"
        ? value.toLocaleString("en")
        : String(value);
    case "percent":
      return typeof value === "number" ? `${value}%` : String(value);
    case "money":
      return typeof value === "number"
        ? formatMoneyCents(value, resolveCurrencyCode(format.currency, row))
        : String(value);
    case "enum":
      return format.labels[String(value)] ?? String(value);
    case "date":
      return value instanceof Date
        ? value.toISOString().slice(0, 10)
        : String(value);
    case "datetime":
      return value instanceof Date
        ? value.toISOString().replace("T", " ").slice(0, 16)
        : String(value);
    case "text":
    case "multiline":
    case "markdown":
    case "email":
    case "url":
    case "color":
    case "custom":
      return String(value);
  }
};
