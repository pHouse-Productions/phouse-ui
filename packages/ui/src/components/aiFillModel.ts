import {
  formatDateOnly,
  formatTimeOnly,
  isDateOnly,
  isTimeOnly,
} from "../utils/dateOnly";
import { orderFieldsByDependency } from "./fieldOrder";
import { formatCents, parseCents } from "./money";
import {
  areValuesEqual,
  createDraft,
  createRow,
  getRows,
  isFieldVisible,
  type RecordFormField,
  type RecordFormRowsField,
} from "./recordFormModel";

/** A file or image the app passes along. The UI only shows its name. */
export type AiAttachment = {
  id: string;
  name: string;
  /** Such as "application/pdf". */
  type?: string;
  uri?: string;
};

export type AiFillNoticeKind = "warning" | "unmatched" | "ambiguity";

export type AiFillNotice = {
  id?: string;
  kind: AiFillNoticeKind;
  title?: string;
  message: string;
  field?: string;
};

export type AiFillNoticeItem = AiFillNotice & { id: string };

/** One of several possible values for a field. */
export type AiFillCandidate = {
  value: AiFieldValue;
  label: string;
  /** Tells similar candidates apart, such as an address. */
  detail?: string;
};

/** A field with more than one possible value. A person picks one. */
export type AiFillAmbiguity = {
  id?: string;
  /** The form field a pick fills in. */
  field: string;
  /** Defaults to "Which site?" for a field with the label "Site". */
  question?: string;
  candidates: readonly AiFillCandidate[];
};

export type AiFillAmbiguityItem = AiFillAmbiguity & {
  id: string;
  question: string;
  /** Why the last pick was not used. */
  error?: string;
};

export type AiFillTurn = {
  prompt: string;
  attachments?: readonly AiAttachment[];
  appliedFields: readonly string[];
  notices?: readonly AiFillNoticeItem[];
};

export type AiFillSnapshot<Name extends string = string> = {
  previousValues: Readonly<Record<string, unknown>>;
  appliedFields: readonly Name[];
  previousAiFilledKeys: readonly Name[];
  previousUserEditedKeys?: readonly Name[];
};

export type AiFillInput = {
  prompt: string;
  attachments?: AiAttachment[];
  /** Present on follow-up turns (1-indexed). */
  turn?: number;
  /** Completed prior turns when sending a follow-up. */
  history?: readonly AiFillTurn[];
  /** What the form holds when the request starts, on every turn. */
  currentValues?: Readonly<Record<string, unknown>>;
  /**
   * Keys a person edited, on every turn. Follow-up turns never change them. The
   * first turn can still suggest a new value, which a person can undo.
   */
  userEditedKeys?: readonly string[];
};

export type AiFillContext = {
  /** Aborts when a person cancels, or the form goes away. Pass it to `fetch`. */
  signal: AbortSignal;
};

export type AiFieldValue = unknown;

/** Turns one suggested value into what the form holds, or rejects it. */
export type AiFillValueMapper<Name extends string = string> = (input: {
  name: Name;
  value: AiFieldValue;
  /** The form with the values accepted so far, such as the parent field. */
  values: Readonly<Record<string, unknown>>;
}) => { value: unknown } | null;

export type AiFillResult = {
  /** Suggested values by field name. Leave out fields with no suggestion. */
  fields: Readonly<
    Record<
      string,
      | {
          value: AiFieldValue;
          /** From 0 to 1. */
          confidence?: number;
          /** Where the value came from, in a few words. */
          reason?: string;
        }
      | undefined
    >
  >;
  /** Structured warnings, unmatched details or ambiguities for the user. */
  notices?: readonly AiFillNotice[];
  /** Fields with several possible values, shown as buttons to pick from. */
  ambiguous?: readonly AiFillAmbiguity[];
};

export type AiProposal<TValue = string | boolean> = {
  /** What the control shows now. */
  value: TValue;
  /** What undo brings back. */
  previousValue: TValue;
  confidence?: number;
  reason?: string;
};
/** Open suggestions by field name. */
export type AiProposals<TValue = string | boolean> = Readonly<
  Record<string, AiProposal<TValue>>
>;

/** True when a value counts as blank for follow-up fill rules. */
export const isBlankValue = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);

/**
 * Suggested rows as the form holds them. Locked fields keep what the form has. A
 * suggested row belongs to the row with the same locked values, or else to the row
 * in the same place. Any other row is new.
 */
const toDraftRows = (
  field: RecordFormRowsField,
  value: AiFieldValue,
  held: unknown,
) => {
  const rows = getRows(value).map((row) => ({
    ...row,
    ...createDraft<Record<string, unknown>>(field.fields),
    ...Object.fromEntries(
      field.fields.flatMap((inner) => {
        const fitting = toDraftValue(inner, row[inner.name]);
        return fitting === undefined ? [] : [[inner.name, fitting]];
      }),
    ),
  }));
  const locked = field.fields.filter((inner) => inner.disabled);
  if (locked.length === 0) return rows;
  const heldRows = getRows(held);
  const used = new Set<number>();
  const matches = rows.map((row: Readonly<Record<string, unknown>>, at) => {
    const isSame = (index: number) =>
      heldRows[index] !== undefined &&
      !used.has(index) &&
      locked.every(({ name }) =>
        areValuesEqual(row[name], heldRows[index]?.[name]),
      );
    const match = isSame(at)
      ? at
      : heldRows.findIndex((_row, index) => isSame(index));
    if (match >= 0) used.add(match);
    return match;
  });
  return rows.map((row, at) => {
    const match = matches[at] ?? -1;
    const source =
      heldRows[match >= 0 ? match : used.has(at) ? -1 : at] ??
      createRow(field, field.newRow);
    return {
      ...row,
      ...Object.fromEntries(locked.map(({ name }) => [name, source[name]])),
    };
  });
};

/** A suggestion as the control holds it, or undefined when it cannot fit. */
const toDraftValue = (
  field: RecordFormField,
  value: AiFieldValue,
  /** What the form has now, for the locked fields in rows. */
  held?: unknown,
): unknown => {
  if (value === undefined) return undefined;
  if (field.kind === "custom") return value;
  if (field.kind === "rows")
    return Array.isArray(value) ? toDraftRows(field, value, held) : undefined;
  if (field.type === "switch")
    return typeof value === "boolean" ? value : undefined;
  if (
    value !== null &&
    typeof value !== "string" &&
    typeof value !== "number" &&
    typeof value !== "boolean"
  )
    return undefined;
  const text = value === null ? "" : String(value);
  if (field.kind === "money") {
    // A number is cents, as in the schema. Text is read as someone would type it.
    const cents = typeof value === "number" ? value : parseCents(text);
    if (cents === undefined) return "";
    return Number.isSafeInteger(cents) ? formatCents(cents) : undefined;
  }
  if (field.type === "combobox")
    // Only a list that is complete can say that a value does not exist.
    return text === "" ||
      field.searchFn ||
      field.loading ||
      field.options?.some((item) => item.value === text && !item.disabled)
      ? text
      : undefined;
  if (field.type === "select") {
    const option = field.options.find((item) => item.value === text);
    return option && !option.disabled ? text : undefined;
  }
  if (field.type === "date" && text !== "")
    return isDateOnly(text) ? text : undefined;
  if (field.type === "time" && text !== "")
    return isTimeOnly(text) ? text : undefined;
  if (field.type === "number" && text !== "")
    return Number.isFinite(Number(text.replaceAll(",", ""))) ? text : undefined;
  return text;
};

/**
 * Suggestions worth showing. Unknown, disabled and skipped fields, and values that
 * do not fit or that `mapValue` rejects, are dropped. Accepted values that are
 * already there end up in `unchanged`.
 */
export const getProposals = (
  fields: readonly RecordFormField[],
  draft: Readonly<Record<string, unknown>>,
  result: Pick<AiFillResult, "fields">,
  {
    skipKeys,
    mapValue,
  }: { skipKeys?: ReadonlySet<string>; mapValue?: AiFillValueMapper } = {},
): { proposals: AiProposals<unknown>; unchanged: ReadonlySet<string> } => {
  const proposals: Record<string, AiProposal<unknown>> = {};
  const unchanged = new Set<string>();
  const values = { ...draft };
  const queue = orderFieldsByDependency(fields);
  const waiting = new Set<string>();
  // Hidden fields join the end once, for an answer further on that shows them.
  for (const field of queue) {
    const { name } = field;
    if (skipKeys?.has(name)) continue;
    const suggestion = result.fields[name];
    // A suggestion nobody can see could never be checked.
    if (!isFieldVisible(field, values)) {
      if (!waiting.has(name)) queue.push(field);
      waiting.add(name);
      continue;
    }
    if (!suggestion || field.disabled || suggestion.value === undefined)
      continue;
    const accepted = mapValue
      ? mapValue({ name, value: suggestion.value, values: { ...values } })
      : suggestion;
    if (!accepted) continue;
    const value = toDraftValue(field, accepted.value, draft[name]);
    if (value === undefined) continue;
    const previousValue =
      draft[name] !== undefined
        ? draft[name]
        : createDraft<Record<string, unknown>>([field])[name];
    values[name] = value;
    if (areValuesEqual(value, previousValue)) {
      unchanged.add(name);
      continue;
    }
    const { confidence, reason } = suggestion;
    proposals[name] = { value, previousValue, confidence, reason };
  }
  return { proposals, unchanged };
};

/** A draft value in the words the control uses. */
export const describeDraftValue = (
  field: RecordFormField,
  value: unknown,
): string => {
  if (field.kind === "custom") {
    if (field.formatValue) return field.formatValue(value);
    if (value === null || value === undefined) return "";
    if (Array.isArray(value)) return value.map(String).join(", ");
    if (typeof value === "boolean") return value ? "On" : "Off";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  }
  if (field.kind === "rows") {
    const { length } = getRows(value);
    return `${length} ${length === 1 ? "row" : "rows"}`;
  }
  if (typeof value === "boolean") return value ? "On" : "Off";
  const text = value === null || value === undefined ? "" : String(value);
  if (field.kind === "money") {
    const cents = parseCents(text);
    return cents === undefined || Number.isNaN(cents)
      ? text
      : `${cents < 0 ? "-" : ""}${field.prefix ?? "$"}${formatCents(Math.abs(cents), { grouped: true })}`;
  }
  if (field.type === "combobox")
    return (
      [...(field.options ?? []), ...(field.selectedOptions ?? [])].find(
        (item) => item.value === text,
      )?.label ?? text
    );
  if (field.type === "select")
    return field.options.find((item) => item.value === text)?.label ?? text;
  if (field.type === "date") return formatDateOnly(text);
  if (field.type === "time") return formatTimeOnly(text);
  return field.type === "number" && field.prefix && text !== ""
    ? `${field.prefix}${text}`
    : text;
};
