// @vitest-environment happy-dom
import { StrictMode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ConfirmDialog,
  DoubleConfirmDialog,
  UIProvider,
  type ConfirmDialogProps,
} from "../index";
import { createDeferred } from "../testing/deferred";
import { getRole, getTestId, wait } from "../testing/queries";
import { press, render } from "../testing/render";

const generic = "Check your connection and try again.";
const dialog = (props: Partial<ConfirmDialogProps> = {}) => (
  <StrictMode>
    <UIProvider reducedMotion>
      <ConfirmDialog
        visible
        onClose={() => undefined}
        onConfirm={() => undefined}
        title="Send the quote?"
        {...(props as object)}
      />
    </UIProvider>
  </StrictMode>
);
const text = () => document.body.textContent;
const isBusy = () =>
  getTestId("confirm-action").getAttribute("aria-busy") === "true";
const reject = (message: string) => () => Promise.reject(new Error(message));

describe("when onConfirm fails", () => {
  it("shows the usual words without formatError", async () => {
    const onClose = vi.fn();
    render(dialog({ onClose, onConfirm: reject("Quote Q-7 is locked.") }));
    press(getTestId("confirm-action"));
    await wait();
    expect(text()).toContain(generic);
    expect(text()).not.toContain("locked");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows the server's words with formatError", async () => {
    render(
      dialog({
        onConfirm: reject("Quote Q-7 is locked."),
        formatError: (error) => (error instanceof Error ? error.message : ""),
      }),
    );
    press(getTestId("confirm-action"));
    await wait();
    expect(text()).toContain("Quote Q-7 is locked.");
    expect(text()).not.toContain(generic);
  });

  it.each(["", " \t\n", undefined])(
    "falls back when formatError answers %j",
    async (answer) => {
      render(dialog({ onConfirm: reject("x"), formatError: () => answer }));
      press(getTestId("confirm-action"));
      await wait();
      expect(text()).toContain(generic);
    },
  );

  it("passes on what was thrown when it is not an Error", async () => {
    render(
      dialog({
        onConfirm: () => Promise.reject({ code: "locked" }),
        formatError: (error) => `Code: ${(error as { code: string }).code}`,
      }),
    );
    press(getTestId("confirm-action"));
    await wait();
    expect(text()).toContain("Code: locked");
    expect(text()).not.toContain(generic);
  });
});

describe("with your own loading and error", () => {
  it("shows them, and closes for nobody while busy", () => {
    const onClose = vi.fn();
    const view = render(dialog({ onClose, loading: true }));
    expect(isBusy()).toBe(true);
    press(getRole("button", "Cancel"));
    expect(onClose).not.toHaveBeenCalled();
    view.rerender(
      dialog({ onClose, loading: false, error: "No credit left." }),
    );
    expect(isBusy()).toBe(false);
    expect(text()).toContain("No credit left.");
    view.rerender(dialog({ onClose, loading: false, error: null }));
    expect(text()).not.toContain("No credit left.");
  });

  it("stays open when the handler only starts a request", async () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    render(dialog({ onClose, onConfirm, loading: false }));
    press(getTestId("confirm-action"));
    await wait();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes after a promise, unless it brought an error", async () => {
    const onClose = vi.fn();
    const answer = createDeferred<string | null>();
    const Host = ({ promise }: { promise: Promise<string | null> }) => {
      const [error, setError] = useState<string | null>(null);
      return dialog({
        onClose,
        error,
        onConfirm: async () => setError(await promise),
      });
    };
    const view = render(<Host promise={answer.promise} />);
    press(getTestId("confirm-action"));
    expect(isBusy()).toBe(true);
    await answer.resolve("The card was declined.");
    expect(text()).toContain("The card was declined.");
    expect(onClose).not.toHaveBeenCalled();
    view.rerender(<Host promise={Promise.resolve(null)} />);
    press(getTestId("confirm-action"));
    await wait();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps the tick while a request runs", async () => {
    render(
      <UIProvider reducedMotion>
        <DoubleConfirmDialog
          visible
          onClose={() => undefined}
          onConfirm={() => undefined}
          title="Pay?"
          acknowledgement="I checked it."
          loading={false}
        />
      </UIProvider>,
    );
    press(getRole("checkbox", "I checked it."));
    press(getTestId("confirm-action"));
    await wait();
    expect(
      getRole("checkbox", "I checked it.").getAttribute("aria-checked"),
    ).toBe("true");
  });
});

it("still closes by itself after a plain handler", async () => {
  const onClose = vi.fn();
  render(dialog({ onClose }));
  press(getTestId("confirm-action"));
  await wait();
  expect(onClose).toHaveBeenCalledTimes(1);
});

describe("confirmDisabled", () => {
  it("holds the confirm button back, with or without an acknowledgement", () => {
    const onConfirm = vi.fn();
    const { rerender } = render(dialog({ onConfirm, confirmDisabled: true }));
    press(getTestId("confirm-action"));
    expect(onConfirm).not.toHaveBeenCalled();

    const double = (confirmDisabled: boolean) => (
      <UIProvider reducedMotion>
        <DoubleConfirmDialog
          visible
          onClose={() => undefined}
          onConfirm={onConfirm}
          title="Delete it?"
          acknowledgement="I understand"
          confirmDisabled={confirmDisabled}
        />
      </UIProvider>
    );
    rerender(double(true));
    press(getRole("checkbox", "I understand"));
    press(getTestId("confirm-action"));
    expect(onConfirm).not.toHaveBeenCalled();
    rerender(double(false));
    press(getTestId("confirm-action"));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
