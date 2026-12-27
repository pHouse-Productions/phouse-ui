// @vitest-environment happy-dom
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { pressKey, renderHook } from "../testing/render";
import { useDisclosure, type UseDisclosureOptions } from "./useDisclosure";

const setup = (options: UseDisclosureOptions = {}) =>
  renderHook(useDisclosure, options);

describe("useDisclosure", () => {
  it("owns its state and reports changes", () => {
    const onOpenChange = vi.fn();
    const hook = setup({ onOpenChange });
    expect(hook.current.isOpen).toBe(false);
    act(() => hook.current.open());
    expect(hook.current.isOpen).toBe(true);
    act(() => hook.current.toggle());
    expect(hook.current.isOpen).toBe(false);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("follows a controlled value", () => {
    const onOpenChange = vi.fn();
    const hook = setup({ isOpen: false, onOpenChange });
    act(() => hook.current.open());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(hook.current.isOpen).toBe(false);
    hook.rerender({ isOpen: true, onOpenChange });
    expect(hook.current.isOpen).toBe(true);
  });

  it("closes on Escape only while open and enabled", () => {
    const onOpenChange = vi.fn();
    const hook = setup({ onOpenChange });
    pressKey("Escape");
    expect(onOpenChange).not.toHaveBeenCalled();
    act(() => hook.current.open());
    pressKey("Escape");
    expect(hook.current.isOpen).toBe(false);

    const locked = setup({ defaultOpen: true, closeOnEscape: false });
    pressKey("Escape");
    expect(locked.current.isOpen).toBe(true);
  });

  it("closes the newest layer first", () => {
    const outer = setup({ defaultOpen: true });
    const inner = setup({ defaultOpen: true });
    pressKey("Escape");
    expect([outer.current.isOpen, inner.current.isOpen]).toEqual([true, false]);
    pressKey("Escape");
    expect(outer.current.isOpen).toBe(false);
  });

  it("links the trigger to the content", () => {
    const hook = setup({ id: "filters" });
    expect(hook.current.getTriggerProps()).toMatchObject({
      "aria-expanded": false,
      "aria-controls": undefined,
    });
    act(() => hook.current.getTriggerProps().onPress());
    expect(hook.current.getTriggerProps()).toMatchObject({
      "aria-expanded": true,
      "aria-controls": "filters",
    });
    expect(hook.current.getOverlayProps()).toMatchObject({
      id: "filters",
      role: "region",
    });
    expect(
      hook.current.getOverlayProps({ role: "dialog", modal: true }),
    ).toMatchObject({ role: "dialog", "aria-modal": true, tabIndex: -1 });
  });
});
