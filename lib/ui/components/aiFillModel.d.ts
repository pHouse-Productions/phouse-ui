import type { RecordFormDraft, RecordFormField } from "./recordFormModel.js";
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
    fields: Readonly<Record<string, {
        value: AiFieldValue;
        /** From 0 to 1. */
        confidence?: number;
        /** Where the value came from, in a few words. */
        reason?: string;
    } | undefined>>;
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
/**
 * Suggestions worth showing. Unknown and disabled fields, values that do not
 * fit and values already there are dropped.
 */
export declare const getProposals: (fields: readonly RecordFormField[], draft: RecordFormDraft, result: AiFillResult) => AiProposals;
/** A draft value in the words the control uses. */
export declare const describeDraftValue: (field: RecordFormField, value: string | boolean) => string;
