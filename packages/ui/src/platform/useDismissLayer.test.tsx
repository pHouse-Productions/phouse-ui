// @vitest-environment happy-dom
import { act } from "react";
import { Modal, Text } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pressKey, releaseKey, render, renderHook } from "../testing/render";
import { useDismissLayer } from "./useDismissLayer";

const heard = vi.fn();
const listen = () => document.addEventListener("keyup", heard);
afterEach(() => {
  document.removeEventListener("keyup", heard);
  heard.mockReset();
  // Ends what a test left waiting.
  act(() => void window.dispatchEvent(new Event("blur")));
});

const openLayer = () => {
  const onDismiss = vi.fn();
  const hook = renderHook(useDismissLayer, { active: true, onDismiss });
  return {
    onDismiss,
    close: () => hook.rerender({ active: false, onDismiss }),
  };
};

describe("the Escape that closes a layer", () => {
  it("does not also close a React Native Web Modal under it", () => {
    const onRequestClose = vi.fn();
    render(
      <Modal visible onRequestClose={onRequestClose}>
        <Text>Under</Text>
      </Modal>,
    );
    const { onDismiss, close } = openLayer();
    pressKey("Escape");
    expect(onDismiss).toHaveBeenCalledOnce();
    // The layer is gone before the key comes up.
    close();
    releaseKey("Escape");
    expect(onRequestClose).not.toHaveBeenCalled();

    pressKey("Escape");
    releaseKey("Escape");
    expect(onRequestClose).toHaveBeenCalledOnce();
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("hides one keyup only, and only of Escape", () => {
    listen();
    const { close } = openLayer();
    pressKey("Escape");
    close();
    releaseKey("a");
    expect(heard).toHaveBeenCalledTimes(1);
    releaseKey("Escape");
    expect(heard).toHaveBeenCalledTimes(1);
    releaseKey("Escape");
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it("hides the keyup of a key held down", () => {
    listen();
    const { close } = openLayer();
    pressKey("Escape");
    close();
    pressKey("Escape", document.body, { repeat: true });
    releaseKey("Escape");
    expect(heard).not.toHaveBeenCalled();
  });

  it.each([
    ["a new press", () => pressKey("Escape")],
    ["a blur", () => act(() => void window.dispatchEvent(new Event("blur")))],
    [
      "a hidden page",
      () =>
        act(() => void document.dispatchEvent(new Event("visibilitychange"))),
    ],
  ])("stops waiting after %s", (_, end) => {
    listen();
    const { close } = openLayer();
    pressKey("Escape");
    close();
    end();
    releaseKey("Escape");
    expect(heard).toHaveBeenCalledOnce();
  });

  it("works again for the next layer, and leaves no listeners", () => {
    const added = vi.spyOn(document, "addEventListener");
    const removed = vi.spyOn(document, "removeEventListener");
    listen();
    const outer = openLayer();
    const inner = openLayer();
    pressKey("Escape");
    inner.close();
    releaseKey("Escape");
    pressKey("Escape");
    outer.close();
    releaseKey("Escape");
    expect(outer.onDismiss).toHaveBeenCalledOnce();
    expect(inner.onDismiss).toHaveBeenCalledOnce();
    expect(heard).not.toHaveBeenCalled();
    const count = (spy: typeof added | typeof removed) =>
      spy.mock.calls.filter(
        ([type, handler]) => type === "keyup" && handler !== heard,
      ).length;
    expect(count(added)).toBe(2);
    expect(count(removed)).toBe(count(added));
    vi.restoreAllMocks();
  });

  it("leaves Escape alone when no layer takes it", () => {
    listen();
    openLayer().close();
    pressKey("Escape");
    releaseKey("Escape");
    expect(heard).toHaveBeenCalledOnce();
  });
});
