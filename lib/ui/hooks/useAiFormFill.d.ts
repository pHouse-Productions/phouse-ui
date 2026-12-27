import { type AiAttachment, type AiFillInput, type AiFillNoticeItem, type AiFillResult, type AiFillTurn } from "../components/aiFillModel.js";
import { type RecordFormField } from "../components/recordFormModel.js";
export type AiFormFillMode = "review" | "apply";
export type UseAiFormFillOptions<Name extends string> = {
    fields: readonly RecordFormField<Name>[];
    /** What the form holds now, such as `useRecordForm().draft`. */
    values: Readonly<Record<string, unknown>>;
    /** Writes a field, such as `useRecordForm().setValue`. */
    onChange: (name: Name, value: unknown) => void;
    /** Your backend. A rejected promise sets `error`. */
    onAiFill?: (input: AiFillInput) => Promise<AiFillResult>;
    /** `review` keeps per-field Accept/Undo badges. `apply` applies immediately with Undo. */
    mode?: AiFormFillMode;
    /** Keys a person edited that follow-up turns and undo must preserve. */
    userEditedKeys?: ReadonlySet<string> | readonly string[];
    /** Baseline values considered "default" during follow-up turns. */
    defaultValues?: Readonly<Record<string, unknown>>;
};
/**
 * Suggested values for a form. Supports iterative follow-up turns that update
 * blank, default or AI-filled keys while preserving user-edited keys, built-in
 * apply-then-undo snapshots, and structured notices.
 */
export declare const useAiFormFill: <Name extends string>({ fields, values, onChange, onAiFill, mode, userEditedKeys: controlledUserEdited, defaultValues, }: UseAiFormFillOptions<Name>) => {
    prompt: string;
    setPrompt: import("react").Dispatch<import("react").SetStateAction<string>>;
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
    /** Suggestions nobody has settled yet, by field. */
    proposals: Readonly<Record<string, import("../index.js").AiProposal>>;
    pendingCount: number;
    /** Keeps the value. Call it too when a person accepts a suggestion. */
    acceptField: (name: Name) => void;
    /** Brings back the value from before the suggestion. */
    undoField: (name: Name) => void;
    acceptAll: () => void;
    discardAll: () => void;
    /** Completed turns in this session. */
    turns: readonly AiFillTurn[];
    turnCount: number;
    isFollowUp: boolean;
    /** Keys currently protected from follow-up overwrites and undo. */
    userEditedKeys: Set<string>;
    markUserEdited: (name: Name) => void;
    unmarkUserEdited: (name: Name) => void;
    /** Keys filled by AI that may be refined on follow-up turns. */
    aiFilledKeys: ReadonlySet<Name>;
    /** Structured warnings, unmatched items and ambiguities from the last fill. */
    notices: readonly AiFillNoticeItem[];
    dismissNotice: (id: string) => void;
    clearNotices: () => void;
    /** True when the most recent applied turn can be reverted. */
    canUndoApply: boolean;
    lastAppliedCount: number;
    undoApply: () => boolean;
    clearUndo: () => void;
    /** Clears history, notices, snapshots, proposals and tracked edits. */
    reset: () => void;
};
export type AiFormFill<Name extends string = string> = ReturnType<typeof useAiFormFill<Name>>;
