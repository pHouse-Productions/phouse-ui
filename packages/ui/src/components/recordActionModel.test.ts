// @vitest-environment happy-dom
import Clock from "lucide-react-native/icons/clock";
import { describe, expect, it, vi } from "vitest";
import {
  placeRecordActions,
  toRecordMenuItem,
  type RecordAction,
  type RecordActionSlot,
  type RecordActionTone,
} from "./recordActionModel";

const make = (
  id: string,
  slot: RecordActionSlot,
  tone?: RecordActionTone,
): RecordAction => ({ id, slot, tone, label: id, icon: Clock, run: vi.fn() });
const place = (...args: Parameters<typeof placeRecordActions>) => {
  const { footer, bar, menu } = placeRecordActions(...args);
  const ids = (actions: RecordAction[]) => actions.map(({ id }) => id);
  return { footer: ids(footer), bar: ids(bar), menu: ids(menu) };
};

describe("placeRecordActions", () => {
  it("puts each action in its slot, with the footer's primary last", () => {
    expect(
      place([
        make("accept", "footer", "primary"),
        make("decline", "footer"),
        make("copy", "bar"),
        make("archive", "menu"),
      ]),
    ).toEqual({
      footer: ["decline", "accept"],
      bar: ["copy"],
      menu: ["archive"],
    });
    expect(place([])).toEqual({ footer: [], bar: [], menu: [] });
  });

  it("moves what does not fit to the menu, in the declared order", () => {
    const actions = [
      make("f1", "footer"),
      make("m1", "menu"),
      make("f2", "footer"),
      make("b1", "bar"),
      make("b2", "bar"),
      make("b3", "bar"),
      make("f3", "footer", "primary"),
    ];
    expect(place(actions)).toEqual({
      footer: ["f1", "f3"],
      bar: ["b1", "b2"],
      menu: ["m1", "f2", "b3"],
    });
    expect(place(actions, { footer: 0, bar: 3 })).toEqual({
      footer: [],
      bar: ["b1", "b2", "b3"],
      menu: ["f1", "m1", "f2", "f3"],
    });
  });

  it("puts danger last in the menu and keeps the order in each group", () => {
    expect(
      place(
        [
          make("delete", "menu", "danger"),
          make("cancel", "menu"),
          make("purge", "bar", "danger"),
          make("archive", "menu", "primary"),
        ],
        { bar: 0 },
      ).menu,
    ).toEqual(["cancel", "archive", "delete", "purge"]);
  });
});

describe("toRecordMenuItem", () => {
  it("shows the reason in place of the description", () => {
    const action = { ...make("a", "menu", "danger"), description: "For good." };
    const run = vi.fn();
    expect(toRecordMenuItem(action, run, false)).toMatchObject({
      description: "For good.",
      destructive: true,
      disabled: false,
    });
    expect(
      toRecordMenuItem({ ...action, unavailable: "Billed." }, run, false),
    ).toMatchObject({ description: "Billed.", disabled: true });
    expect(toRecordMenuItem(action, run, true).disabled).toBe(true);
  });
});
