import { type AiAttachment, type AiFillInput, type AiFillResult } from "../components/aiFillModel.js";
import type { RecordFormDraft, RecordFormField } from "../components/recordFormModel.js";
export type UseAiFormFillOptions<Name extends string> = {
    fields: readonly RecordFormField<Name>[];
    /** What the form holds now, such as `useRecordForm().draft`. */
    values: RecordFormDraft;
    /** Writes a field, such as `useRecordForm().setValue`. */
    onChange: (name: Name, value: string | boolean) => void;
    /** Your backend. A rejected promise sets `error`. */
    onAiFill?: (input: AiFillInput) => Promise<AiFillResult>;
};
/**
 * Suggested values for a form. They show in the fields right away, marked as
 * suggestions, until a person accepts or undoes each one.
 */
export declare const useAiFormFill: <Name extends string>({ fields, values, onChange, onAiFill, }: UseAiFormFillOptions<Name>) => {
    prompt: string;
    setPrompt: import("react").Dispatch<import("react").SetStateAction<string>>;
    attachments: readonly AiAttachment[];
    addAttachment: (attachment: AiAttachment) => void;
    removeAttachment: (id: string) => void;
    canFill: boolean;
    isFilling: boolean;
    error: string | null;
    /** The last request worked but had nothing new to suggest. */
    foundNothing: boolean;
    /** Asks for suggestions. Resolves to true when the request worked. */
    fill: () => Promise<boolean>;
    /** Sends the last request again. */
    retry: () => Promise<boolean>;
    /** Suggestions nobody has settled yet, by field. */
    proposals: Readonly<Record<string, import("../index.js").AiProposal>>;
    pendingCount: number;
    /** Keeps the value. Call it too when a person edits the field. */
    acceptField: (name: Name) => void;
    /** Brings back the value from before the suggestion. */
    undoField: (name: Name) => void;
    acceptAll: () => void;
    discardAll: () => void;
};
export type AiFormFill<Name extends string = string> = ReturnType<typeof useAiFormFill<Name>>;
