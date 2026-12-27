import { type UseAiChatOptions } from "../hooks/useAiChat.js";
import { type SlotProps } from "../theme/slots.js";
export type AiChatPanelProps = SlotProps<"AiChatPanel"> & UseAiChatOptions & {
    title?: string;
    description?: string;
    /** Questions to start with, shown while the conversation is empty. */
    suggestions?: readonly string[];
    placeholder?: string;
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
