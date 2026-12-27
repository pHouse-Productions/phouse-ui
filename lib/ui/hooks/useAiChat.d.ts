import { type AiAction, type AiChatMessage } from "../components/aiChatModel.js";
export type AiChatSendInput = {
    text: string;
    /** The conversation so far, with the new message last. */
    messages: readonly AiChatMessage[];
    /** Adds a reply or replaces the one with the same id, while you stream. */
    update: (message: AiChatMessage) => void;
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
    onSend: (input: AiChatSendInput) => void | AiChatMessage | Promise<void | AiChatMessage>;
    /** Runs an approved action. A rejected promise marks it as failed. */
    onApproveAction?: (action: AiAction) => void | Promise<void>;
    onRejectAction?: (action: AiAction) => void | Promise<void>;
    /** Called when a person chooses "Edit in form" on an action card. */
    onEditAction?: (action: AiAction) => void;
    /** Set it when the reply streams after `onSend` resolves. */
    isStreaming?: boolean;
};
/** A conversation with an assistant that asks before it acts. */
export declare const useAiChat: ({ messages: controlled, defaultMessages, onMessagesChange, onSend, onApproveAction, onRejectAction, onEditAction, isStreaming: streamsOutside, }: UseAiChatOptions) => {
    /** The conversation, with each action's current status filled in. */
    messages: AiChatMessage[];
    draft: string;
    setDraft: import("react").Dispatch<import("react").SetStateAction<string>>;
    isStreaming: boolean;
    canSend: boolean;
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
