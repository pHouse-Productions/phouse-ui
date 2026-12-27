import {
  formatDateOnly,
  formatTimeOnly,
  isDateOnly,
  isTimeOnly,
} from "../utils/dateOnly";
import { areValuesEqual, type RecordFormField } from "./recordFormModel";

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
  /** Current form values when sending a follow-up. */
  currentValues?: Readonly<Record<string, unknown>>;
  /** Keys a person edited that follow-up turns must preserve. */
  userEditedKeys?: readonly string[];
};

export type AiFieldValue = unknown;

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

/** A suggestion as the control holds it, or undefined when it cannot fit. */
const toDraftValue = (field: RecordFormField, value: AiFieldValue): unknown => {
  if (value === undefined) return undefined;
  if (field.kind === "custom") return value;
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
 * Suggestions worth showing. Unknown, disabled and skipped fields, values that
 * do not fit and values already there are dropped.
 */
export const getProposals = (
  fields: readonly RecordFormField[],
  draft: Readonly<Record<string, unknown>>,
  result: AiFillResult,
  options?: { skipKeys?: ReadonlySet<string> },
): AiProposals<unknown> => {
  const proposals: Record<string, AiProposal<unknown>> = {};
  for (const field of fields) {
    if (options?.skipKeys?.has(field.name)) continue;
    const suggestion = result.fields[field.name];
    if (!suggestion || field.disabled) continue;
    const value = toDraftValue(field, suggestion.value);
    const fallback =
      field.kind === "custom"
        ? field.defaultValue
        : field.type === "switch"
          ? false
          : "";
    const previousValue =
      draft[field.name] !== undefined ? draft[field.name] : fallback;
    if (value === undefined || areValuesEqual(value, previousValue)) continue;
    const { confidence, reason } = suggestion;
    proposals[field.name] = { value, previousValue, confidence, reason };
  }
  return proposals;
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
  if (typeof value === "boolean") return value ? "On" : "Off";
  const text = value === null || value === undefined ? "" : String(value);
  if (field.type === "select")
    return field.options.find((item) => item.value === text)?.label ?? text;
  if (field.type === "date") return formatDateOnly(text);
  if (field.type === "time") return formatTimeOnly(text);
  return field.type === "number" && field.prefix && text !== ""
    ? `${field.prefix}${text}`
    : text;
};
