// @vitest-environment happy-dom
import Clock from "lucide-react-native/icons/clock";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import type { RecordAction } from "../components/recordActionModel";
import { createDeferred, settle } from "../testing/deferred";
import { renderHook } from "../testing/render";
import {
  useRecordActions,
  type UseRecordActionsOptions,
} from "./useRecordActions";

const make = (extra: Partial<RecordAction> = {}) => ({
  id: "log",
  slot: "bar" as const,
  label: "Log hours",
  icon: Clock,
  run: vi.fn<RecordAction["run"]>(),
  ...extra,
});
const setup = (options: UseRecordActionsOptions) =>
  renderHook(useRecordActions, options);
const flush = () => act(settle);

describe("useRecordActions", () => {
  it("runs at once when nothing is unsaved", () => {
    const action = make();
    const hook = setup({ actions: [action] });
    act(() => hook.current.run(action));
    expect(action.run).toHaveBeenCalledOnce();
    expect(hook.current.pendingId).toBeUndefined();
  });

  it("does not run while busy or unavailable", () => {
    const action = make();
    const blocked = make({ unavailable: "Not started yet." });
    const hook = setup({ actions: [action], busy: true });
    act(() => hook.current.run(action));
    hook.rerender({ actions: [blocked] });
    act(() => hook.current.run(blocked));
    expect(action.run).not.toHaveBeenCalled();
    expect(blocked.run).not.toHaveBeenCalled();
  });

  it("asks once about unsaved edits and runs only after a yes", async () => {
    const action = make();
    const other = make({ id: "other" });
    const answers = [createDeferred<boolean>(), createDeferred<boolean>()];
    let asked = 0;
    const confirmDiscard = vi.fn(async () => answers[asked++]?.promise ?? true);
    const hook = setup({
      actions: [action, other],
      dirty: true,
      confirmDiscard,
    });
    act(() => {
      hook.current.run(action);
      hook.current.run(other);
    });
    expect(confirmDiscard).toHaveBeenCalledOnce();
    await answers[0]?.resolve(false);
    expect(action.run).not.toHaveBeenCalled();

    act(() => hook.current.run(action));
    await answers[1]?.resolve(true);
    expect(action.run).toHaveBeenCalledOnce();
    expect(other.run).not.toHaveBeenCalled();
  });

  it("skips the question for an action that keeps the edits", () => {
    const action = make({ keepsEdits: true });
    const confirmDiscard = vi.fn(() => false);
    const hook = setup({ actions: [action], dirty: true, confirmDiscard });
    act(() => hook.current.run(action));
    expect(confirmDiscard).not.toHaveBeenCalled();
    expect(action.run).toHaveBeenCalledOnce();
  });

  it("runs what the action became while the question was open", async () => {
    const before = make();
    const after = make();
    const answer = createDeferred<boolean>();
    const options = { dirty: true, confirmDiscard: () => answer.promise };
    const hook = setup({ actions: [before], ...options });
    act(() => hook.current.run(before));
    hook.rerender({ actions: [after], ...options });
    await answer.resolve(true);
    expect(before.run).not.toHaveBeenCalled();
    expect(after.run).toHaveBeenCalledOnce();
  });

  it("runs nothing when the action went away meanwhile", async () => {
    const action = make();
    const answer = createDeferred<boolean>();
    const options = { dirty: true, confirmDiscard: () => answer.promise };
    const hook = setup({ actions: [action], ...options });
    act(() => hook.current.run(action));
    hook.rerender({ actions: [make({ unavailable: "Billed." })], ...options });
    await answer.resolve(true);
    expect(action.run).not.toHaveBeenCalled();
  });

  it("runs one action at a time while its promise is open", async () => {
    const work = createDeferred();
    const action = make({ run: vi.fn(() => work.promise) });
    const other = make({ id: "other" });
    const hook = setup({ actions: [action, other] });
    act(() => {
      hook.current.run(action);
      hook.current.run(action);
    });
    expect(hook.current.pendingId).toBe("log");
    act(() => hook.current.run(other));
    expect(action.run).toHaveBeenCalledOnce();
    expect(other.run).not.toHaveBeenCalled();
    await work.resolve();
    expect(hook.current.pendingId).toBeUndefined();
    act(() => hook.current.run(other));
    expect(other.run).toHaveBeenCalledOnce();
  });

  it("reports to the newest onError", async () => {
    const work = createDeferred();
    const action = make({ run: () => work.promise });
    const before = vi.fn();
    const after = vi.fn();
    const hook = setup({ actions: [action], onError: before });
    act(() => hook.current.run(action));
    hook.rerender({ actions: [action], onError: after });
    await work.reject("Offline");
    expect(before).not.toHaveBeenCalled();
    expect(after).toHaveBeenCalledExactlyOnceWith(new Error("Offline"));
  });

  it("hands a rejection or a throw to onError, then runs again", async () => {
    const error = new Error("Offline");
    const onError = vi.fn();
    const rejects = make({ run: vi.fn(() => Promise.reject(error)) });
    const throws = make({
      run: vi.fn(() => {
        throw error;
      }),
    });
    const hook = setup({ actions: [rejects], onError });
    act(() => hook.current.run(rejects));
    await flush();
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
    expect(hook.current.pendingId).toBeUndefined();
    act(() => hook.current.run(throws));
    await flush();
    expect(onError).toHaveBeenCalledTimes(2);
  });
});
