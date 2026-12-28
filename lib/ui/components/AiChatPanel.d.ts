import { type ReactNode } from "react";
import { type UseAiChatOptions } from "../hooks/useAiChat.js";
import { type SlotProps } from "../theme/slots.js";
import { type AiAction, type AiChatMessage } from "./aiChatModel.js";
export type AiChatActionRenderProps = {
    action: AiAction;
    message: AiChatMessage;
    onApprove: (action: AiAction, approval: {
        acknowledged: boolean;
    }) => Promise<void>;
    onReject: (action: AiAction) => Promise<void>;
    onEdit?: () => void;
    defaultCard: ReactNode;
};
export type AiChatComposerRenderProps = {
    draft: string;
    setDraft: (value: string) => void;
    send: (text?: string) => void;
    canSend: boolean;
    isStreaming: boolean;
    placeholder: string;
    extras?: ReactNode;
    maxLength?: number;
    /** Stops the reply. Set when the panel has `onStop`. */
    stop?: () => void;
};
export type AiChatPanelProps = SlotProps<"AiChatPanel"> & UseAiChatOptions & {
    title?: string;
    description?: string;
    /** Questions to start with, shown while the conversation is empty. */
    suggestions?: readonly string[];
    placeholder?: string;
    /** Custom content renderer for messages (e.g., Markdown and links). Return undefined to use the default text renderer. */
    renderMessageContent?: (message: AiChatMessage) => ReactNode;
    /** Extra controls placed in the panel header (embedded or overlay). */
    headerSlot?: ReactNode;
    /** Pinned context bar rendered above the scrollable message list. */
    contextSlot?: ReactNode;
    /** Extra controls below the composer input (e.g., voice/mic button, recording bar, char count). */
    composerExtras?: ReactNode;
    /** Replaces the default composer inside the sticky footer. */
    renderComposer?: (props: AiChatComposerRenderProps) => ReactNode;
    /** Customizes or wraps HITL action cards inside assistant messages. */
    renderActionCard?: (props: AiChatActionRenderProps) => ReactNode;
    /** Asks for a new proposal, for an action that can no longer run. */
    onAskAgainAction?: (action: AiAction) => void;
} & ({
    /** Fills its parent, which needs a height. */
    presentation?: "embedded";
    /** Set true when the panel reaches the bottom of the screen. */
    safeArea?: boolean;
} | {
    /** A side drawer on wide screens and a full sheet on phones. */
    presentation: "overlay";
    visible: boolean;
    onClose: () => void;
});
/**
 * A conversation with an assistant. It shows what the assistant is doing, and
 * asks before anything is changed or sent.
 */
export declare const AiChatPanel: (props: AiChatPanelProps) => import("react").JSX.Element;
