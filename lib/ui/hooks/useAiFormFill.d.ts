import { type AiAttachment, type AiFillAmbiguityItem, type AiFillCandidate, type AiFillContext, type AiFillInput, type AiFillNoticeItem, type AiFillResult, type AiFillTurn, type AiFillValueMapper, type AiProposals } from "../components/aiFillModel.js";
import { type RecordFormDraftValue, type RecordFormField } from "../components/recordFormModel.js";
import type { SetValueOptions } from "./useRecordForm.js";
export type AiFormFillMode = "review" | "apply";
export type UseAiFormFillOptions<Name extends string, TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>> = {
    fields: readonly RecordFormField<Name>[];
    /** What the form holds now, such as `useRecordForm().draft`. */
    values: TValues;
    /**
     * Writes a field, such as `useRecordForm().setValue`. An undo passes `release`
     * when the value it brings back was not a person's own.
     */
    onChange: (name: Name, value: RecordFormDraftValue<TValues>, options?: SetValueOptions) => void;
    /** Your backend. A rejected promise sets `error`. */
    onAiFill?: (input: AiFillInput, context: AiFillContext) => Promise<AiFillResult>;
    /**
     * Turns each suggested or picked value into what the form holds. Return null to
     * reject it, or `{ value: null }` to accept an empty value.
     */
    mapValue?: AiFillValueMapper<Name>;
    /** `review` keeps per-field Accept/Undo badges. `apply` applies immediately with Undo. */
    mode?: AiFormFillMode;
    /** Keys a person edited that follow-up turns and undo must preserve. */
    userEditedKeys?: ReadonlySet<string> | readonly string[];
    /** Baseline values considered "default" during follow-up turns. */
    defaultValues?: Readonly<Record<string, unknown>>;
};
export type AiFormFill<Name extends string = string, TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>> = {
    prompt: string;
    setPrompt: (value: string) => void;
    attachments: readonly AiAttachment[];
    addAttachment: (attachment: AiAttachment) => void;
    removeAttachment: (id: string) => void;
    canFill: boolean;
    isFilling: boolean;
    error: string | null;
    /** The last request worked but had nothing new to suggest or report. */
    foundNothing: boolean;
    /** Asks for suggestions or follow-up updates. Resolves to true when it worked. */
    fill: (givenPrompt?: string) => Promise<boolean>;
    /** Sends the last request again. */
    retry: () => Promise<boolean>;
    /** Stops the request that is running. The prompt stays, to change or resend. */
    cancel: () => void;
    /** Suggestions nobody has settled yet, by field. */
    proposals: AiProposals<RecordFormDraftValue<TValues>>;
    pendingCount: number;
    /** Keeps the value. Call it too when a person accepts a suggestion. */
    acceptField: (name: Name) => void;
    /**
     * Brings back the value from before the suggestion. It also undoes open
     * suggestions on the fields that depend on this one.
     */
    undoField: (name: Name) => void;
    acceptAll: () => void;
    discardAll: () => void;
    /** Completed turns in this session. */
    turns: readonly AiFillTurn[];
    turnCount: number;
    isFollowUp: boolean;
    /** Keys currently protected from follow-up overwrites and undo. */
    userEditedKeys: ReadonlySet<string>;
    markUserEdited: (name: Name) => void;
    unmarkUserEdited: (name: Name) => void;
    /** Keys filled by AI that may be refined on follow-up turns. */
    aiFilledKeys: ReadonlySet<string>;
    /** Structured warnings, unmatched items and ambiguities from the last fill. */
    notices: readonly AiFillNoticeItem[];
    dismissNotice: (id: string) => void;
    clearNotices: () => void;
    /** Fields with several possible values that nobody has picked from yet. */
    ambiguous: readonly AiFillAmbiguityItem[];
    /**
     * Fills the field with a person's pick. Returns false, and keeps the choice
     * open, when the form cannot take that value.
     */
    pickCandidate: (id: string, candidate: AiFillCandidate) => boolean;
    dismissAmbiguous: (id: string) => void;
    /** True when the most recent applied turn can be reverted. */
    canUndoApply: boolean;
    lastAppliedCount: number;
    undoApply: () => boolean;
    clearUndo: () => void;
    /** Clears history, notices, snapshots, proposals and tracked edits. */
    reset: () => void;
};
/**
 * Suggested values for a form. Supports iterative follow-up turns that update
 * blank, default or AI-filled keys while preserving user-edited keys, built-in
 * apply-then-undo snapshots, and structured notices.
 */
export declare function useAiFormFill<Name extends string, TValues extends Readonly<Record<string, unknown>> = Record<string, string | boolean>>(options: UseAiFormFillOptions<Name, TValues>): AiFormFill<Name, TValues>;
