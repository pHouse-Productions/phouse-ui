import {
  formatDateOnly,
  formatTimeOnly,
  isDateOnly,
  isTimeOnly,
} from "../utils/dateOnly";
import type { RecordFormDraft, RecordFormField } from "./recordFormModel";

/** A file or image the app passes along. The UI only shows its name. */
export type AiAttachment = {
  id: string;
  name: string;
  /** Such as "application/pdf". */
  type?: string;
  uri?: string;
};

export type AiFillInput = {
  prompt: string;
  attachments?: AiAttachment[];
};

export type AiFieldValue = string | number | boolean | null;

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
};

export type AiProposal = {
  /** What the control shows now. */
  value: string | boolean;
  /** What undo brings back. */
  previousValue: string | boolean;
  confidence?: number;
  reason?: string;
};
/** Open suggestions by field name. */
export type AiProposals = Readonly<Record<string, AiProposal>>;

/** A suggestion as the control holds it, or undefined when it cannot fit. */
const toDraftValue = (
  field: RecordFormField,
  value: AiFieldValue,
): string | boolean | undefined => {
  if (field.type === "switch")
    return typeof value === "boolean" ? value : undefined;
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
 * Suggestions worth showing. Unknown and disabled fields, values that do not
 * fit and values already there are dropped.
 */
export const getProposals = (
  fields: readonly RecordFormField[],
  draft: RecordFormDraft,
  result: AiFillResult,
): AiProposals => {
  const proposals: Record<string, AiProposal> = {};
  for (const field of fields) {
    const suggestion = result.fields[field.name];
    if (!suggestion || field.disabled) continue;
    const value = toDraftValue(field, suggestion.value);
    const previousValue =
      draft[field.name] ?? (field.type === "switch" ? false : "");
    if (value === undefined || value === previousValue) continue;
    const { confidence, reason } = suggestion;
    proposals[field.name] = { value, previousValue, confidence, reason };
  }
  return proposals;
};

/** A draft value in the words the control uses. */
export const describeDraftValue = (
  field: RecordFormField,
  value: string | boolean,
): string => {
  if (typeof value === "boolean") return value ? "On" : "Off";
  if (field.type === "select")
    return field.options.find((item) => item.value === value)?.label ?? value;
  if (field.type === "date") return formatDateOnly(value);
  if (field.type === "time") return formatTimeOnly(value);
  return field.type === "number" && field.prefix && value !== ""
    ? `${field.prefix}${value}`
    : value;
};
