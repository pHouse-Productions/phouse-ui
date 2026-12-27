import { describe, expect, it } from "vitest";
import {
  createToast,
  defaultToastDuration,
  getVisibleToasts,
  maxVisibleToasts,
  toastReducer,
  type ToastState,
} from "./toastReducer";

const enqueue = (state: ToastState, id: string) =>
  toastReducer(state, {
    type: "enqueue",
    toast: createToast(id, { title: `Toast ${id}` }),
  });
const queueOf = (...ids: string[]) => ids.reduce(enqueue, [] as ToastState);
const idsOf = (state: ToastState) => state.map(({ id }) => id);

describe("toast queue", () => {
  it("fills in defaults and keeps an explicit persistent duration", () => {
    expect(createToast("a", { title: "Saved" })).toMatchObject({
      tone: "info",
      duration: defaultToastDuration,
    });
    expect(createToast("a", { title: "Saved", duration: null }).duration).toBe(
      null,
    );
  });

  it("enqueues in order without changing the previous state", () => {
    const before = queueOf("a");
    expect(idsOf(enqueue(before, "b"))).toEqual(["a", "b"]);
    expect(idsOf(before)).toEqual(["a"]);
  });

  it("ignores an id that is already queued", () => {
    expect(idsOf(enqueue(queueOf("a"), "a"))).toEqual(["a"]);
  });

  it("caps visible toasts and holds the rest", () => {
    const state = queueOf("a", "b", "c", "d");
    expect(state).toHaveLength(4);
    expect(getVisibleToasts(state)).toHaveLength(maxVisibleToasts);
    expect(idsOf(getVisibleToasts(state, 2))).toEqual(["a", "b"]);
  });

  it("promotes a waiting toast after a dismissal", () => {
    const state = toastReducer(queueOf("a", "b", "c", "d"), {
      type: "dismiss",
      id: "b",
    });
    expect(idsOf(getVisibleToasts(state))).toEqual(["a", "c", "d"]);
  });

  it("ignores unknown dismissals and clears everything", () => {
    const state = queueOf("a", "b");
    expect(toastReducer(state, { type: "dismiss", id: "z" })).toEqual(state);
    expect(toastReducer(state, { type: "clear" })).toEqual([]);
  });
});
