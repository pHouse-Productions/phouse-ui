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
}) => {
    value: unknown;
} | null;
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
export type AiProposals<TValue = string | boolean> = Readonly<Record<string, AiProposal<TValue>>>;
/** True when a value counts as blank for follow-up fill rules. */
export declare const isBlankValue: (value: unknown) => boolean;
/**
 * Suggestions worth showing. Unknown, disabled and skipped fields, and values that
 * do not fit or that `mapValue` rejects, are dropped. Accepted values that are
 * already there end up in `unchanged`.
 */
export declare const getProposals: (fields: readonly RecordFormField[], draft: Readonly<Record<string, unknown>>, result: Pick<AiFillResult, "fields">, { skipKeys, mapValue, }?: {
    skipKeys?: ReadonlySet<string>;
    mapValue?: AiFillValueMapper;
}) => {
    proposals: AiProposals<unknown>;
    unchanged: ReadonlySet<string>;
};
/** A draft value in the words the control uses. */
export declare const describeDraftValue: (field: RecordFormField, value: unknown) => string;
