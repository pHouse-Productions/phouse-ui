import { type RecordFormField } from "./recordFormModel.js";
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
export type AiFillNoticeItem = AiFillNotice & {
    id: string;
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
    /** Current form values when sending a follow-up. */
    currentValues?: Readonly<Record<string, unknown>>;
    /** Keys a person edited that follow-up turns must preserve. */
    userEditedKeys?: readonly string[];
};
export type AiFieldValue = unknown;
export type AiFillResult = {
    /** Suggested values by field name. Leave out fields with no suggestion. */
    fields: Readonly<Record<string, {
        value: AiFieldValue;
        /** From 0 to 1. */
        confidence?: number;
        /** Where the value came from, in a few words. */
        reason?: string;
    } | undefined>>;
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
export type AiProposals<TValue = string | boolean> = Readonly<Record<string, AiProposal<TValue>>>;
/** True when a value counts as blank for follow-up fill rules. */
export declare const isBlankValue: (value: unknown) => boolean;
/**
 * Suggestions worth showing. Unknown, disabled and skipped fields, values that
 * do not fit and values already there are dropped.
 */
export declare const getProposals: (fields: readonly RecordFormField[], draft: Readonly<Record<string, unknown>>, result: AiFillResult, options?: {
    skipKeys?: ReadonlySet<string>;
}) => AiProposals<unknown>;
/** A draft value in the words the control uses. */
export declare const describeDraftValue: (field: RecordFormField, value: unknown) => string;
