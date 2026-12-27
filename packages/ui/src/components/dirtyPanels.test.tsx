// @vitest-environment happy-dom
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  BottomSheet,
  Dialog,
  Drawer,
  UIProvider,
  type DialogProps,
} from "../index";
import { getRole, getTestId, queryRole, wait } from "../testing/queries";
import { press, pressKey, render } from "../testing/render";

const FullDialog = (props: DialogProps) => <Dialog {...props} size="full" />;
const panels = { BottomSheet, Dialog, Drawer, FullDialog };
type Extra = {
  dirty?: boolean;
  dirtyMessage?: string;
  confirmDiscard?: () => Promise<boolean>;
};

describe.each(Object.keys(panels) as (keyof typeof panels)[])("%s", (name) => {
  const Panel = panels[name];
  const setup = (extra: Extra) => {
    const onClose = vi.fn();
    const Page = () => {
      const [open, setOpen] = useState(true);
      return (
        <UIProvider>
          <Panel
            visible={open}
            title="Edit job"
            onClose={() => {
              onClose();
              setOpen(false);
            }}
            {...extra}
          >
            {null}
          </Panel>
        </UIProvider>
      );
    };
    render(<Page />);
    return onClose;
  };
  const question = () => queryRole("alertdialog", "Discard your changes?");
  const ways = {
    backdrop: () => press(getTestId("overlay-backdrop")),
    Escape: () => pressKey("Escape"),
    "the close button": () => press(getRole("button", "Close")),
  };

  it.each(Object.entries(ways))("asks before %s discards", async (_, leave) => {
    const onClose = setup({ dirty: true, dirtyMessage: "The note is lost." });
    leave();
    await wait();
    expect(onClose).not.toHaveBeenCalled();
    expect(question()?.textContent).toContain("The note is lost.");
    press(getRole("button", "Keep editing"));
    await wait(200);
    expect(question()).toBeUndefined();
    expect(queryRole("dialog", "Edit job")).toBeDefined();
    leave();
    await wait();
    press(getTestId("confirm-action"));
    await wait(250);
    expect(onClose).toHaveBeenCalledOnce();
    expect(queryRole("dialog", "Edit job")).toBeUndefined();
  });

  it("closes the question first on Escape", async () => {
    const onClose = setup({ dirty: true });
    pressKey("Escape");
    await wait();
    pressKey("Escape");
    await wait(200);
    expect(question()).toBeUndefined();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes at once when nothing changed", async () => {
    const onClose = setup({});
    pressKey("Escape");
    expect(onClose).toHaveBeenCalledOnce();
    await wait(250);
    expect(queryRole("dialog", "Edit job")).toBeUndefined();
  });

  it("can ask in your own way", async () => {
    const confirmDiscard = vi
      .fn<() => Promise<boolean>>()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const onClose = setup({ dirty: true, confirmDiscard });
    pressKey("Escape");
    await wait();
    expect(question()).toBeUndefined();
    expect(onClose).not.toHaveBeenCalled();
    pressKey("Escape");
    await wait();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
