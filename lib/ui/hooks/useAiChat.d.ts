import { type AiAction, type AiActionOutcome, type AiChatMessage } from "../components/aiChatModel.js";
export type AiChatSendInput = {
    text: string;
    /** The conversation so far, with the new message last. */
    messages: readonly AiChatMessage[];
    /** Adds a reply or replaces the one with the same id, while you stream. */
    update: (message: AiChatMessage) => void;
};
export type AiChatSendContext = {
    /** Aborts when a person presses Stop. Pass it to `fetch`. */
    signal: AbortSignal;
};
export type UseAiChatOptions = {
    /**
     * Controls the conversation. Pair it with `onMessagesChange`, or add the
     * messages yourself in `onSend`. Leave it out to let the hook own them.
     */
    messages?: readonly AiChatMessage[];
    defaultMessages?: readonly AiChatMessage[];
    onMessagesChange?: (messages: readonly AiChatMessage[]) => void;
    /**
     * Your backend. Resolve to the reply, or call `update` as it streams. A
     * rejected promise sets `error` and allows a retry.
     */
    onSend: (input: AiChatSendInput, context: AiChatSendContext) => void | AiChatMessage | Promise<void | AiChatMessage>;
    /**
     * Runs an approved action. A rejected promise marks it as failed. Resolve to an
     * outcome for anything else, such as `{ status: "conflict" }`.
     */
    onApproveAction?: (action: AiAction) => void | AiActionOutcome | Promise<void | AiActionOutcome>;
    onRejectAction?: (action: AiAction) => void | Promise<void>;
    /** Called when a person chooses "Edit in form" on an action card. */
    onEditAction?: (action: AiAction) => void;
    /** Set it when the reply streams after `onSend` resolves. */
    isStreaming?: boolean;
    /** Controls the text being written. Pair it with `onDraftChange`. */
    draft?: string;
    onDraftChange?: (draft: string) => void;
    /** Runs when a person stops a reply, for work that `signal` does not reach. */
    onStop?: () => void;
    /** The most characters a message may have. */
    maxLength?: number;
};
/** A conversation with an assistant that asks before it acts. */
export declare const useAiChat: ({ messages: controlled, defaultMessages, onMessagesChange, onSend, onApproveAction, onRejectAction, onEditAction, isStreaming: streamsOutside, draft: controlledDraft, onDraftChange, onStop, maxLength, }: UseAiChatOptions) => {
    /** The conversation, with each action's current status filled in. */
    messages: AiChatMessage[];
    draft: string;
    setDraft: (next: string) => void;
    isStreaming: boolean;
    canSend: boolean;
    /** Stops the reply that is coming in, and marks it as stopped. */
    stop: () => void;
    error: string | null;
    /** Sends the draft, or the given text. Resolves to true when it worked. */
    send: (given?: string) => Promise<boolean>;
    /** Sends the last message again without repeating it in the list. */
    retry: () => Promise<boolean>;
    dismissError: () => void;
    /**
     * Runs an action a person approved. A destructive one does nothing without
     * `acknowledged`, which must come from that person's own tap.
     */
    approveAction: (id: string, { acknowledged }?: {
        acknowledged?: boolean;
    }) => Promise<boolean>;
    rejectAction: (id: string) => Promise<boolean>;
    editAction: (id: string) => void;
};
export type AiChat = ReturnType<typeof useAiChat>;
