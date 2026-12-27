// @vitest-environment happy-dom
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderHook } from "../testing/render";
import { useHitlConfirm, type UseHitlConfirmOptions } from "./useHitlConfirm";

const setup = (overrides: Partial<UseHitlConfirmOptions> = {}) => {
  const onConfirm = vi.fn<UseHitlConfirmOptions["onConfirm"]>();
  return {
    onConfirm,
    hitl: renderHook(useHitlConfirm, { onConfirm, ...overrides }),
  };
};

describe("useHitlConfirm", () => {
  it("does nothing until someone acknowledges", async () => {
    const { hitl, onConfirm } = setup();
    expect(hitl.current.canConfirm).toBe(false);
    await act(() => hitl.current.confirm());
    expect(onConfirm).not.toHaveBeenCalled();

    act(() => hitl.current.setAcknowledged(true));
    expect(hitl.current.canConfirm).toBe(true);
    await act(() => hitl.current.confirm());
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("needs a new acknowledgement for the next action", async () => {
    const { hitl, onConfirm } = setup();
    act(() => hitl.current.setAcknowledged(true));
    await act(() => hitl.current.confirm());
    expect(hitl.current.canConfirm).toBe(false);
    await act(() => hitl.current.confirm());
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("runs once while an action is in progress", async () => {
    let finish = () => {};
    const onConfirm = vi.fn(
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    const { hitl } = setup({ onConfirm });
    act(() => hitl.current.setAcknowledged(true));
    await act(async () => {
      void hitl.current.confirm();
      expect(await hitl.current.confirm()).toBe(false);
    });
    expect(hitl.current).toMatchObject({ isPending: true, canConfirm: false });
    await act(async () => finish());
    expect(hitl.current.isPending).toBe(false);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("reports a failure, keeps the acknowledgement and allows a retry", async () => {
    const onConfirm = vi
      .fn<UseHitlConfirmOptions["onConfirm"]>()
      .mockRejectedValueOnce(new Error("offline"));
    const { hitl } = setup({ onConfirm });
    act(() => hitl.current.setAcknowledged(true));
    await act(() => hitl.current.confirm());
    expect(hitl.current).toMatchObject({ hasFailed: true, canConfirm: true });
    await act(() => hitl.current.confirm());
    expect(hitl.current.hasFailed).toBe(false);
  });

  it("forgets the acknowledgement on reset", () => {
    const { hitl } = setup();
    act(() => hitl.current.setAcknowledged(true));
    act(() => hitl.current.reset());
    expect(hitl.current).toMatchObject({
      acknowledged: false,
      canConfirm: false,
    });
  });

  it("skips the first step when told to", () => {
    const { hitl } = setup({ requiresAcknowledgement: false });
    expect(hitl.current.canConfirm).toBe(true);
  });
});
