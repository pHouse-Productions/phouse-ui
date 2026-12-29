// @vitest-environment happy-dom
import { act } from "react";
import { Platform } from "react-native";
import { describe, expect, it, vi } from "vitest";
import {
  Dialog,
  Input,
  ShortcutProvider,
  UIProvider,
  useKeyboardShortcut,
  type KeyboardShortcutOptions,
} from "../index";
import "../testing/globals";
import { focus, pressKey, render } from "../testing/render";
import { getKeyLabels, matchesShortcut, parseShortcut } from "./shortcutModel";

const Shortcut = ({
  keys,
  onPress,
  ...options
}: KeyboardShortcutOptions & {
  keys: string | string[];
  onPress: () => void;
}) => {
  useKeyboardShortcut(keys, onPress, options);
  return null;
};

const event = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent("keydown", { key, ...init });

describe("shortcut keys", () => {
  it("reads mod as Cmd on a Mac and Ctrl elsewhere", () => {
    const mac = parseShortcut("mod+K", true);
    expect(matchesShortcut(mac, event("k", { metaKey: true }))).toBe(true);
    expect(matchesShortcut(mac, event("k", { ctrlKey: true }))).toBe(false);
    const other = parseShortcut("mod+K", false);
    expect(matchesShortcut(other, event("k", { ctrlKey: true }))).toBe(true);
    expect(getKeyLabels("mod+shift+k", true)).toEqual(["⌘", "⇧", "K"]);
    expect(getKeyLabels("mod+Escape", false)).toEqual(["Ctrl", "Esc"]);
  });

  it("wants exactly the named modifiers, but lets a sign need Shift", () => {
    const matches = (text: string, press: KeyboardEvent) =>
      matchesShortcut(parseShortcut(text, false), press);
    expect(matches("c", event("c", { ctrlKey: true }))).toBe(false);
    expect(matches("c", event("C", { shiftKey: true }))).toBe(false);
    expect(matches("?", event("?", { shiftKey: true }))).toBe(true);
    expect(matches("mod++", event("+", { ctrlKey: true }))).toBe(true);
    // The same key with a Russian layout.
    const russian = event("л", { ctrlKey: true, code: "KeyK" });
    expect(matches("mod+k", russian)).toBe(true);
  });
});

describe("useKeyboardShortcut", () => {
  it("leaves fields alone unless asked", () => {
    const [create, open] = [vi.fn(), vi.fn()];
    const { container } = render(
      <UIProvider>
        <Shortcut keys={["c", "/"]} onPress={create} />
        <Shortcut keys="mod+k" onPress={open} allowInInputs />
        <Input value="" onChangeText={() => {}} aria-label="Name" />
        <select />
        <div contentEditable suppressContentEditableWarning />
        <input type="checkbox" />
      </UIProvider>,
    );
    const field = container.querySelector("input")!;
    for (const target of [
      field,
      container.querySelector("select")!,
      container.querySelector("[contenteditable]")!,
    ])
      pressKey("c", target);
    expect(create).not.toHaveBeenCalled();
    focus(field);
    pressKey("k", field, { ctrlKey: true });
    expect(open).toHaveBeenCalledOnce();
    pressKey("c", container.querySelector('[type="checkbox"]')!);
    pressKey("/");
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("ignores the key press without a key that autofill sends", () => {
    const open = vi.fn();
    const onError = vi.fn((error: Event) => error.preventDefault());
    const { container } = render(
      <UIProvider>
        <Shortcut keys="mod+k" onPress={open} allowInInputs />
        <Input value="" onChangeText={() => {}} aria-label="Email" />
      </UIProvider>,
    );
    window.addEventListener("error", onError);
    try {
      const autofill = new Event("keydown", { bubbles: true });
      act(() => {
        container.querySelector("input")!.dispatchEvent(autofill);
      });
    } finally {
      window.removeEventListener("error", onError);
    }
    expect(onError).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });

  it("runs only the newest, once, also with a provider inside another", () => {
    const [first, second] = [vi.fn(), vi.fn()];
    const page = (isEnabled: boolean) => (
      <UIProvider>
        <Shortcut keys="j" onPress={first} allowRepeat />
        <ShortcutProvider>
          <Shortcut keys="j" onPress={second} enabled={isEnabled} />
        </ShortcutProvider>
      </UIProvider>
    );
    const view = render(page(true));
    pressKey("j");
    pressKey("j", document.body, { repeat: true });
    expect([first, second].map((run) => run.mock.calls.length)).toEqual([0, 1]);
    view.rerender(page(false));
    pressKey("j");
    pressKey("j", document.body, { repeat: true });
    expect([first, second].map((run) => run.mock.calls.length)).toEqual([2, 1]);
  });

  it("waits behind an open dialog, which gets Escape first", () => {
    const [behind, always, onClose] = [vi.fn(), vi.fn(), vi.fn()];
    render(
      <UIProvider reducedMotion>
        <Shortcut keys={["c", "Escape"]} onPress={behind} />
        <Shortcut keys="mod+k" onPress={always} allowInOverlays />
        <Dialog visible onClose={onClose} title="Edit" />
      </UIProvider>,
    );
    pressKey("c");
    pressKey("Escape");
    expect(behind).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();
    pressKey("k", document.body, { ctrlKey: true });
    expect(always).toHaveBeenCalledOnce();
  });

  it("does nothing on a phone", () => {
    Platform.OS = "ios";
    const run = vi.fn();
    render(
      <UIProvider>
        <Shortcut keys="c" onPress={run} />
      </UIProvider>,
    );
    pressKey("c");
    expect(run).not.toHaveBeenCalled();
  });
});
