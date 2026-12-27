import { describe, expect, it, vi } from "vitest";
import { resolveControllable } from "./useControllableState";

describe("resolveControllable", () => {
  it("owns the value until a controlled one is given", () => {
    const setOwn = vi.fn();
    const onChange = vi.fn();
    const [value, set] = resolveControllable({
      controlled: undefined,
      own: false,
      setOwn,
      onChange,
    });
    expect(value).toBe(false);
    set(true);
    expect(setOwn).toHaveBeenCalledWith(true);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("follows the owner, even when the value is false", () => {
    const setOwn = vi.fn();
    const onChange = vi.fn();
    const [value, set] = resolveControllable({
      controlled: false,
      own: true,
      setOwn,
      onChange,
    });
    expect(value).toBe(false);
    set(true);
    expect(setOwn).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
