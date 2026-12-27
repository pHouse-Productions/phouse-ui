// @vitest-environment happy-dom
import { act } from "react";
import { Keyboard } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "../testing/render";
import { useDisclosure } from "./useDisclosure";

// The rest of the module graph stays on its web build.
vi.mock("../keyboard/keyboard", () => ({
  dismissKeyboard: () => Keyboard.dismiss(),
}));

describe("dismissKeyboardOnOpen", () => {
  const dismiss = vi.spyOn(Keyboard, "dismiss");
  afterEach(() => dismiss.mockClear());

  it("closes the keyboard when content opens, whoever opens it", () => {
    const own = renderHook(useDisclosure, {});
    expect(dismiss).not.toHaveBeenCalled();
    act(() => own.current.open());
    expect(dismiss).toHaveBeenCalledTimes(1);
    act(() => own.current.close());
    expect(dismiss).toHaveBeenCalledTimes(1);

    const controlled = renderHook(useDisclosure, { isOpen: false });
    controlled.rerender({ isOpen: true });
    expect(dismiss).toHaveBeenCalledTimes(2);
  });

  it("can be turned off", () => {
    const hook = renderHook(useDisclosure, { dismissKeyboardOnOpen: false });
    act(() => hook.current.open());
    expect(dismiss).not.toHaveBeenCalled();
  });
});
