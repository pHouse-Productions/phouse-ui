import { useEffect, useId, useRef, useState } from "react";
import {
  canDecide,
  findAction,
  upsertMessage,
  type AiAction,
  type AiActionStatus,
  type AiChatMessage,
} from "../components/aiChatModel";
import { describeError, useLatestState } from "./useLatestState";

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
  onSend: (
    input: AiChatSendInput,
  ) => void | AiChatMessage | Promise<void | AiChatMessage>;
  /** Runs an approved action. A rejected promise marks it as failed. */
  onApproveAction?: (action: AiAction) => void | Promise<void>;
  onRejectAction?: (action: AiAction) => void | Promise<void>;
  /** Called when a person chooses "Edit in form" on an action card. */
  onEditAction?: (action: AiAction) => void;
  /** Set it when the reply streams after `onSend` resolves. */
  isStreaming?: boolean;
};

type ActionState = { status: AiActionStatus; error?: string };

/** A conversation with an assistant that asks before it acts. */
export const useAiChat = ({
  messages: controlled,
  defaultMessages = [],
  onMessagesChange,
  onSend,
  onApproveAction,
  onRejectAction,
  onEditAction,
  isStreaming: streamsOutside = false,
}: UseAiChatOptions) => {
  const idPrefix = useId();
  const sentCount = useRef(0);
  const own = useLatestState<readonly AiChatMessage[]>(
    controlled ?? defaultMessages,
  );
  const actionStates = useLatestState<Readonly<Record<string, ActionState>>>(
    {},
  );
  const [draft, setDraft] = useState("");
  const [isSending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  const lastSent = useRef<(AiChatMessage & { text: string }) | null>(null);
  const isStreaming = isSending || streamsOutside;

  const latest = useRef({ controlled, onMessagesChange });
  useEffect(() => {
    latest.current = { controlled, onMessagesChange };
  });
  const getMessages = () => latest.current.controlled ?? own.getLatest();
  const changeMessages = (next: readonly AiChatMessage[]) => {
    if (latest.current.controlled) {
      // Several updates can arrive before the owner renders the first one.
      if (latest.current.onMessagesChange) latest.current.controlled = next;
    } else own.update(() => next);
    latest.current.onMessagesChange?.(next);
  };
  const update = (message: AiChatMessage) =>
    changeMessages(upsertMessage(getMessages(), message));

  const request = async (
    message: AiChatMessage & { text: string },
  ): Promise<boolean> => {
    running.current = true;
    lastSent.current = message;
    setSending(true);
    setError(null);
    try {
      const reply = await onSend({
        text: message.text,
        // An owner that adds messages itself may not have added this one yet.
        messages: upsertMessage(getMessages(), message),
        update,
      });
      if (reply) update(reply);
      return true;
    } catch (reason) {
      setError(describeError(reason, "The assistant did not answer."));
      return false;
    } finally {
      running.current = false;
      setSending(false);
    }
  };
  const isBusy = () => running.current || streamsOutside;

  const messages = controlled ?? own.value;
  const getActionState = (action: AiAction): ActionState =>
    actionStates.getLatest()[action.id] ?? {
      status: action.status ?? "pending",
      error: action.error,
    };
  const setActionState = (id: string, state: ActionState) =>
    actionStates.update((current) => ({ ...current, [id]: state }));

  return {
    /** The conversation, with each action's current status filled in. */
    messages: messages.map((message) =>
      message.actions
        ? {
            ...message,
            actions: message.actions.map((action) => ({
              ...action,
              ...getActionState(action),
            })),
          }
        : message,
    ),
    draft,
    setDraft,
    isStreaming,
    canSend: draft.trim() !== "" && !isStreaming,
    error,
    /** Sends the draft, or the given text. Resolves to true when it worked. */
    send: async (given?: string): Promise<boolean> => {
      const text = (given ?? draft).trim();
      if (text === "" || isBusy()) return false;
      if (given === undefined) setDraft("");
      sentCount.current += 1;
      const message = {
        id: `${idPrefix}-user-${sentCount.current}`,
        role: "user" as const,
        text,
      };
      update(message);
      return request(message);
    },
    /** Sends the last message again without repeating it in the list. */
    retry: async (): Promise<boolean> => {
      const message = lastSent.current;
      return message !== null && !isBusy() && request(message);
    },
    dismissError: () => setError(null),
    /**
     * Runs an action a person approved. A destructive one does nothing without
     * `acknowledged`, which must come from that person's own tap.
     */
    approveAction: async (
      id: string,
      { acknowledged = false }: { acknowledged?: boolean } = {},
    ): Promise<boolean> => {
      const action = findAction(getMessages(), id);
      if (!action || !canDecide(getActionState(action).status)) return false;
      if (action.risk === "destructive" && !acknowledged) return false;
      setActionState(id, { status: "submitting" });
      try {
        await onApproveAction?.(action);
        setActionState(id, { status: "approved" });
        return true;
      } catch (reason) {
        setActionState(id, {
          status: "failed",
          error: describeError(reason, "That did not go through. Try again."),
        });
        return false;
      }
    },
    rejectAction: async (id: string): Promise<boolean> => {
      const action = findAction(getMessages(), id);
      if (!action) return false;
      const before = getActionState(action);
      if (!canDecide(before.status)) return false;
      setActionState(id, { status: "submitting" });
      try {
        await onRejectAction?.(action);
        setActionState(id, { status: "rejected" });
        return true;
      } catch (reason) {
        setActionState(id, {
          status: before.status,
          error: describeError(reason, "That was not canceled. Try again."),
        });
        return false;
      }
    },
    editAction: (id: string) => {
      const action = findAction(getMessages(), id);
      if (action) onEditAction?.(action);
    },
  };
};

export type AiChat = ReturnType<typeof useAiChat>;
