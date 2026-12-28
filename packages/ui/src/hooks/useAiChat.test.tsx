// @vitest-environment happy-dom
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import type { AiAction, AiChatMessage } from "../components/aiChatModel";
import { shouldFollowEnd } from "../components/aiChatModel";
import {
  AiChatPanel,
  Button,
  HitlActionCard,
  Text,
  UIProvider,
} from "../index";
import { createDeferred } from "../testing/deferred";
import { press, pressKey, render, renderHook, type } from "../testing/render";
import {
  useAiChat,
  type AiChatSendInput,
  type UseAiChatOptions,
} from "./useAiChat";

const write: AiAction = {
  id: "w",
  risk: "write",
  title: "Update the due date",
  payload: [{ label: "Due", value: "Apr 2" }],
};
const destructive: AiAction = {
  id: "d",
  risk: "destructive",
  title: "Send 3 invoices",
  acknowledgement: "I checked the recipients",
};
const withActions: AiChatMessage[] = [
  { id: "m", role: "assistant", actions: [write, destructive] },
];
const setup = (overrides: Partial<UseAiChatOptions> = {}) => {
  const onSend = vi.fn<UseAiChatOptions["onSend"]>();
  return {
    onSend,
    chat: renderHook(useAiChat, { onSend, ...overrides }),
  };
};
const statusOf = (messages: readonly AiChatMessage[], id: string) =>
  messages.flatMap(({ actions = [] }) => actions).find((a) => a.id === id)
    ?.status;

describe("useAiChat", () => {
  it("sends the draft and streams tool calls into one reply", async () => {
    let finish = () => {};
    const onSend = vi.fn(({ update }: AiChatSendInput) => {
      update({
        id: "r",
        role: "assistant",
        toolCalls: [{ id: "t", label: "Checking", status: "running" }],
      });
      return new Promise<AiChatMessage>((resolve) => {
        finish = () =>
          resolve({
            id: "r",
            role: "assistant",
            text: "Three are open.",
            toolCalls: [{ id: "t", label: "Checked", status: "done" }],
          });
      });
    });
    const { chat } = setup({ onSend });
    act(() => chat.current.setDraft("  What is open? "));
    await act(async () => void chat.current.send());
    expect(chat.current).toMatchObject({ draft: "", isStreaming: true });
    expect(chat.current.messages).toMatchObject([
      { role: "user", text: "What is open?" },
      { id: "r", toolCalls: [{ status: "running" }] },
    ]);
    await act(async () => {
      expect(await chat.current.send("Another")).toBe(false);
    });
    await act(async () => finish());
    expect(chat.current.isStreaming).toBe(false);
    expect(chat.current.messages).toHaveLength(2);
    expect(chat.current.messages[1]).toMatchObject({
      text: "Three are open.",
      toolCalls: [{ status: "done" }],
    });
  });

  it("reports an error and retries without repeating the message", async () => {
    const onSend = vi
      .fn<UseAiChatOptions["onSend"]>()
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValueOnce({ id: "r", role: "assistant", text: "Hi" });
    const { chat } = setup({ onSend });
    await act(async () => void (await chat.current.send("Hello")));
    expect(chat.current.error).toBe("Offline");
    await act(async () => void (await chat.current.retry()));
    expect(chat.current.error).toBeNull();
    expect(chat.current.messages.map(({ text }) => text)).toEqual([
      "Hello",
      "Hi",
    ]);
    expect(onSend.mock.calls[1]?.[0].messages).toHaveLength(1);
  });

  it("leaves messages to an owner that controls them", async () => {
    const onMessagesChange = vi.fn();
    const { chat, onSend } = setup({ messages: [], onMessagesChange });
    await act(async () => void (await chat.current.send("Hello")));
    expect(chat.current.messages).toEqual([]);
    expect(onMessagesChange).toHaveBeenCalledWith([
      expect.objectContaining({ text: "Hello" }),
    ]);
    expect(onSend.mock.calls[0]?.[0].messages).toHaveLength(1);
  });

  it("approves a write once", async () => {
    const onApproveAction = vi.fn();
    const { chat } = setup({ defaultMessages: withActions, onApproveAction });
    expect(statusOf(chat.current.messages, "w")).toBe("pending");
    await act(async () => {
      const [first, second] = await Promise.all([
        chat.current.approveAction("w"),
        chat.current.approveAction("w"),
      ]);
      expect([first, second]).toEqual([true, false]);
    });
    expect(statusOf(chat.current.messages, "w")).toBe("approved");
    expect(onApproveAction).toHaveBeenCalledExactlyOnceWith(write);
  });

  it("rejects an action for good", async () => {
    const onRejectAction = vi.fn();
    const { chat } = setup({ defaultMessages: withActions, onRejectAction });
    await act(async () => void (await chat.current.rejectAction("w")));
    expect(statusOf(chat.current.messages, "w")).toBe("rejected");
    await act(async () => {
      expect(await chat.current.approveAction("w")).toBe(false);
    });
  });

  it("blocks a destructive action until it is acknowledged", async () => {
    const onApproveAction = vi.fn();
    const { chat } = setup({ defaultMessages: withActions, onApproveAction });
    await act(async () => {
      expect(await chat.current.approveAction("d")).toBe(false);
    });
    expect(onApproveAction).not.toHaveBeenCalled();
    expect(statusOf(chat.current.messages, "d")).toBe("pending");
    await act(async () => {
      expect(
        await chat.current.approveAction("d", { acknowledged: true }),
      ).toBe(true);
    });
    expect(statusOf(chat.current.messages, "d")).toBe("approved");
  });

  it("keeps a failed action open with the reason", async () => {
    const onApproveAction = vi
      .fn()
      .mockRejectedValueOnce(new Error("The period is locked"))
      .mockResolvedValueOnce(undefined);
    const { chat } = setup({ defaultMessages: withActions, onApproveAction });
    await act(async () => void (await chat.current.approveAction("w")));
    expect(chat.current.messages[0]?.actions?.[0]).toMatchObject({
      status: "failed",
      error: "The period is locked",
    });
    await act(async () => void (await chat.current.approveAction("w")));
    expect(statusOf(chat.current.messages, "w")).toBe("approved");
  });
});

const byTestId = (id: string) =>
  document.querySelector(`[data-testid="${id}"]`);
const settle = (id: string) => act(async () => press(byTestId(id)));

describe("HitlActionCard", () => {
  const mount = (action: AiAction, onApprove = vi.fn()) => {
    const card = (shown: AiAction) => (
      <UIProvider>
        <HitlActionCard action={shown} onApprove={onApprove} />
      </UIProvider>
    );
    const view = render(card(action));
    return { onApprove, show: (next: AiAction) => view.rerender(card(next)) };
  };

  it("cannot fire a destructive action until the box is ticked", async () => {
    const { onApprove } = mount(destructive);
    expect(byTestId("approve-d")?.getAttribute("aria-disabled")).toBe("true");
    await settle("approve-d");
    expect(onApprove).not.toHaveBeenCalled();
    press(byTestId("acknowledge-d"));
    await settle("approve-d");
    expect(onApprove).toHaveBeenCalledExactlyOnceWith(destructive, {
      acknowledged: true,
    });
    expect(byTestId("action-d")?.textContent).toContain("Approved");
    expect(byTestId("approve-d")).toBeNull();
  });

  it("drops the tick when the action changes", async () => {
    const { onApprove, show } = mount(destructive);
    press(byTestId("acknowledge-d"));
    show({ ...destructive, payload: [{ label: "To", value: "Everyone" }] });
    await settle("approve-d");
    expect(onApprove).not.toHaveBeenCalled();
  });

  it("shows why it failed, keeps the tick and retries", async () => {
    const onApprove = vi.fn().mockRejectedValueOnce(new Error("Mail is down"));
    mount(destructive, onApprove);
    press(byTestId("acknowledge-d"));
    await settle("approve-d");
    expect(byTestId("action-d")?.textContent).toContain("Mail is down");
    await settle("approve-d");
    expect(onApprove).toHaveBeenCalledTimes(2);
    expect(byTestId("action-d")?.textContent).toContain("Approved");
  });

  it.each([
    ["acknowledgement", { acknowledgement: "I checked the new total." }],
    ["risk", { risk: "write" }],
  ] as const)("forgets the tick when the %s changes", async (_, change) => {
    const onApprove = vi.fn();
    const card = (action: AiAction) => (
      <UIProvider>
        <HitlActionCard action={action} onApprove={onApprove} />
      </UIProvider>
    );
    const view = render(card(destructive));
    press(byTestId("acknowledge-d"));
    view.rerender(card({ ...destructive, ...change }));
    view.rerender(card(destructive));
    await settle("approve-d");
    expect(onApprove).not.toHaveBeenCalled();
  });

  it("cancels once when tapped twice at once", async () => {
    const onReject = vi.fn(async () => {});
    render(
      <UIProvider>
        <HitlActionCard
          action={write}
          onApprove={vi.fn()}
          onReject={onReject}
        />
      </UIProvider>,
    );
    await act(async () => {
      const button = byTestId("reject-w");
      for (let taps = 0; taps < 2; taps += 1)
        button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(onReject).toHaveBeenCalledTimes(1);
  });

  it("cancels a write", async () => {
    const { onApprove } = mount(write);
    await settle("reject-w");
    expect(byTestId("action-w")?.textContent).toContain("Canceled");
    expect(onApprove).not.toHaveBeenCalled();
  });
});

describe("AiChatPanel", () => {
  it("sends on Enter and runs a destructive action only after the tick", async () => {
    const onApproveAction = vi.fn();
    const onSend = vi.fn<UseAiChatOptions["onSend"]>(() => withActions[0]);
    render(
      <UIProvider>
        <AiChatPanel
          onSend={onSend}
          onApproveAction={onApproveAction}
          suggestions={["Send the invoices"]}
        />
      </UIProvider>,
    );
    const input = byTestId("chat-input");
    type(input, "Send them");
    await act(async () => pressKey("Enter", input ?? document.body));
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(byTestId("chat-suggestion")).toBeNull();

    await settle("approve-w");
    expect(onApproveAction).toHaveBeenCalledTimes(1);
    await settle("approve-d");
    expect(onApproveAction).toHaveBeenCalledTimes(1);
    press(byTestId("acknowledge-d"));
    await settle("approve-d");
    expect(onApproveAction).toHaveBeenCalledTimes(2);
    expect(byTestId("action-d")?.textContent).toContain("Approved");
  });

  it("supports headerSlot, contextSlot, renderMessageContent fallback, composerExtras, and onEditAction", async () => {
    const onEditAction = vi.fn();
    const diffAction: AiAction = {
      id: "edit-me",
      risk: "write",
      title: "Update quote",
      diffs: [{ label: "Amount", before: "$900", after: "$1,150" }],
      warnings: ["Over budget"],
    };
    const messages: AiChatMessage[] = [
      { id: "u1", role: "user", text: "Adjust quote" },
      {
        id: "a1",
        role: "assistant",
        text: "**Updated** quote ready.",
        actions: [diffAction],
      },
    ];
    const { rerender } = render(
      <UIProvider reducedMotion>
        <AiChatPanel
          defaultMessages={messages}
          onSend={vi.fn()}
          onEditAction={onEditAction}
          headerSlot={<Text>Thread #4</Text>}
          contextSlot={<Text>Job WO-104</Text>}
          composerExtras={<Text>0 / 500</Text>}
          renderMessageContent={(msg) =>
            msg.role === "assistant" ? (
              <Text testID={`rich-${msg.id}`}>{`Rich: ${msg.text}`}</Text>
            ) : undefined
          }
          renderActionCard={({ action, defaultCard }) => (
            <div data-testid={`wrapped-${action.id}`}>{defaultCard}</div>
          )}
        />
      </UIProvider>,
    );
    expect(byTestId("chat-header-slot")?.textContent).toContain("Thread #4");
    expect(byTestId("chat-context-slot")?.textContent).toContain("Job WO-104");
    expect(byTestId("chat-composer-extras")?.textContent).toContain("0 / 500");
    expect(byTestId("rich-a1")?.textContent).toBe(
      "Rich: **Updated** quote ready.",
    );
    // User message fell back to default text renderer.
    expect(document.body.textContent).toContain("Adjust quote");
    expect(byTestId("wrapped-edit-me")).toBeTruthy();
    press(byTestId("edit-edit-me"));
    expect(onEditAction).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: "edit-me" }),
    );

    // Overlay mode also mounts headerSlot.
    rerender(
      <UIProvider reducedMotion>
        <AiChatPanel
          presentation="overlay"
          visible
          onClose={vi.fn()}
          onSend={vi.fn()}
          headerSlot={<Text>Overlay header</Text>}
        />
      </UIProvider>,
    );
    expect(byTestId("chat-header-slot")?.textContent).toContain(
      "Overlay header",
    );
  });

  it("replaces composer with renderComposer and sends via provided callback", async () => {
    const onSend = vi.fn<UseAiChatOptions["onSend"]>();
    render(
      <UIProvider reducedMotion>
        <AiChatPanel
          onSend={onSend}
          renderComposer={({ send, setDraft }) => (
            <Button
              testID="custom-send"
              onPress={() => {
                setDraft("Voice note");
                send("Voice note");
              }}
            >
              Send voice
            </Button>
          )}
        />
      </UIProvider>,
    );
    expect(byTestId("chat-input")).toBeNull();
    await settle("custom-send");
    expect(onSend.mock.calls[0]?.[0]).toMatchObject({ text: "Voice note" });
  });
});

describe("stop, draft, maxLength and message status", () => {
  const byTestId = (id: string) =>
    document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

  it("stops a reply, keeps what arrived, and ignores the late rest", async () => {
    const late = createDeferred<AiChatMessage>();
    let input: AiChatSendInput | undefined;
    let signal: AbortSignal | undefined;
    const onStop = vi.fn();
    const { chat } = setup({
      onStop,
      onSend: (given, context) => {
        input = given;
        signal = context.signal;
        given.update({ id: "r", role: "assistant", text: "Three" });
        return late.promise;
      },
    });
    await act(async () => void chat.current.send("What is open?"));
    act(() => chat.current.stop());
    expect(signal?.aborted).toBe(true);
    expect(onStop).toHaveBeenCalledOnce();
    expect(chat.current).toMatchObject({ isStreaming: false, error: null });
    act(() => input?.update({ id: "r", role: "assistant", text: "Three are" }));
    await late.resolve({ id: "r", role: "assistant", text: "Three are open." });
    expect(chat.current.messages[1]).toMatchObject({
      text: "Three",
      status: "stopped",
    });
    // The backend may still say how far it got.
    act(() =>
      input?.update({
        id: "r",
        role: "assistant",
        text: "Three",
        status: "partial",
      }),
    );
    expect(chat.current.messages[1]?.status).toBe("partial");
    await act(async () => {
      expect(await chat.current.send("Again")).toBe(true);
    });
  });

  it("shows no error when a stopped request rejects", async () => {
    const pending = createDeferred();
    const { chat } = setup({ onSend: () => pending.promise });
    await act(async () => void chat.current.send("Hi"));
    act(() => chat.current.stop());
    await pending.reject("Aborted");
    expect(chat.current.error).toBeNull();
  });

  it("swaps Send for Stop only while streaming and only with onStop", () => {
    const onStop = vi.fn();
    const panel = (props: Partial<UseAiChatOptions>) => (
      <UIProvider reducedMotion>
        <AiChatPanel onSend={vi.fn()} {...props} />
      </UIProvider>
    );
    const view = render(panel({ isStreaming: true }));
    expect(byTestId("chat-stop")).toBeNull();
    view.rerender(panel({ isStreaming: true, onStop }));
    expect(byTestId("chat-send")).toBeNull();
    press(byTestId("chat-stop"));
    expect(onStop).toHaveBeenCalledOnce();
    view.rerender(panel({ onStop }));
    expect(byTestId("chat-stop")).toBeNull();
    expect(byTestId("chat-send")).toBeTruthy();
  });

  it("lets the owner hold the draft, and clears it on send", async () => {
    const onDraftChange = vi.fn();
    const { chat, onSend } = setup({ draft: "From the owner", onDraftChange });
    act(() => chat.current.setDraft("Typed"));
    expect(onDraftChange).toHaveBeenLastCalledWith("Typed");
    expect(chat.current.draft).toBe("From the owner");
    await act(async () => void (await chat.current.send()));
    expect(onSend.mock.calls[0]?.[0]).toMatchObject({ text: "From the owner" });
    expect(onDraftChange).toHaveBeenLastCalledWith("");
  });

  it("does not send past maxLength, and counts near the end", async () => {
    const onSend = vi.fn<UseAiChatOptions["onSend"]>();
    const panel = (draft: string) => (
      <UIProvider reducedMotion>
        <AiChatPanel onSend={onSend} maxLength={10} draft={draft} />
      </UIProvider>
    );
    const view = render(panel("Short"));
    expect(byTestId("chat-input")?.getAttribute("maxlength")).toBe("10");
    expect(byTestId("chat-character-count")).toBeNull();
    view.rerender(panel("Twelve chars"));
    expect(byTestId("chat-character-count")?.textContent).toBe(
      "12 of 10 characters",
    );
    pressKey("Enter", byTestId("chat-input") ?? undefined);
    expect(onSend).not.toHaveBeenCalled();
  });

  it("says how a message ended", () => {
    const messages: AiChatMessage[] = [
      { id: "1", role: "assistant", text: "Plain" },
      { id: "2", role: "assistant", text: "Done", status: "complete" },
      {
        id: "3",
        role: "assistant",
        text: "Half",
        toolCalls: [{ id: "t", label: "Checking", status: "running" }],
        status: "partial",
        statusNote: "The connection dropped",
      },
      { id: "4", role: "user", text: "Hi", status: "failed" },
    ];
    render(
      <UIProvider reducedMotion>
        <AiChatPanel onSend={vi.fn()} defaultMessages={messages} />
      </UIProvider>,
    );
    expect(byTestId("message-status-complete")).toBeNull();
    expect(byTestId("message-status-partial")?.textContent).toBe(
      "Incomplete · The connection dropped",
    );
    expect(byTestId("tool-call-running")?.getAttribute("aria-label")).toBe(
      "Checking stopped",
    );
    expect(byTestId("message-status-failed")?.textContent).toBe("Failed");
  });

  it.each(["conflict", "expired", "unknown", "approved", "rejected"] as const)(
    "drops the old error and detail when a retry ends as %s",
    async (status) => {
      const { chat } = setup({
        defaultMessages: [
          {
            id: "m",
            role: "assistant",
            actions: [
              {
                ...write,
                status: "failed",
                error: "Gateway timeout",
                outcomeDetail: "Old detail",
                retryable: true,
              },
            ],
          },
        ],
        onApproveAction: async () => ({ status }),
      });
      const getAction = () => chat.current.messages[0]?.actions?.[0];
      expect(getAction()?.error).toBe("Gateway timeout");
      await act(async () => void (await chat.current.approveAction("w")));
      expect(getAction()).toMatchObject({
        status,
        error: undefined,
        outcomeDetail: undefined,
        retryable: undefined,
      });
    },
  );

  it("keeps an approval outcome, until the owner learns more", async () => {
    const onApproveAction = vi.fn(async () => ({
      status: "unknown" as const,
      outcomeDetail: "The bank did not answer.",
    }));
    const props = { onSend: vi.fn(), onApproveAction, messages: withActions };
    const chat = renderHook(useAiChat, props as UseAiChatOptions);
    const run = () =>
      act(async () => {
        expect(await chat.current.approveAction("w")).toBe(false);
      });
    await run();
    await run();
    expect(onApproveAction).toHaveBeenCalledOnce();
    expect(chat.current.messages[0]?.actions?.[0]).toMatchObject({
      status: "unknown",
      outcomeDetail: "The bank did not answer.",
    });
    chat.rerender({
      ...props,
      messages: [
        {
          id: "m",
          role: "assistant",
          actions: [{ ...write, status: "approved" }],
        },
      ],
    });
    expect(statusOf(chat.current.messages, "w")).toBe("approved");
  });
});

describe("shouldFollowEnd", () => {
  const atEnd = {
    follows: true,
    lastOffset: 500,
    offset: 500,
    viewHeight: 400,
    contentHeight: 900,
  };
  it("keeps following when a tall reply moves the end away", () => {
    expect(shouldFollowEnd({ ...atEnd, contentHeight: 1200 })).toBe(true);
  });
  it("stops when someone scrolls up, until they return to the end", () => {
    const reading = { ...atEnd, offset: 300 };
    expect(shouldFollowEnd(reading)).toBe(false);
    const stopped = { ...atEnd, follows: false, lastOffset: 300 };
    expect(shouldFollowEnd({ ...stopped, offset: 350 })).toBe(false);
    expect(shouldFollowEnd({ ...stopped, offset: 480 })).toBe(true);
  });
});
