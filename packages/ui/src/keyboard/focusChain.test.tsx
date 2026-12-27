// @vitest-environment happy-dom
import { act } from "react";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  KeyboardSafeView,
  KeyboardStickyFooter,
  RecordForm,
  UIProvider,
} from "../index";
import { press, pressKey, render, setWindowWidth } from "../testing/render";
import {
  getFocusOrder,
  getFocusTarget,
  getReturnKey,
  type FocusChainField,
} from "./focusChain";
import { getKeyboardLift } from "./keyboard";
import { KeyboardToolbarBar } from "./KeyboardToolbar";

const fields: FocusChainField[] = [
  { name: "title" },
  { name: "site", isText: false },
  { name: "code", disabled: true },
  { name: "notes", multiline: true },
  { name: "amount" },
];

describe("focus chain", () => {
  it("skips disabled and non-text fields in both directions", () => {
    expect(getFocusOrder(fields).map(({ name }) => name)).toEqual([
      "title",
      "notes",
      "amount",
    ]);
    expect(getFocusTarget(fields, "title", 1)).toBe("notes");
    expect(getFocusTarget(fields, "amount", -1)).toBe("notes");
    expect(getFocusTarget(fields, "title", -1)).toBeNull();
    expect(getFocusTarget(fields, "amount", 1)).toBeNull();
    expect(getFocusTarget(fields, "code", 1)).toBeNull();
    expect(getFocusTarget(fields, null, 1)).toBeNull();
  });

  it("says Next, keeps Return for new lines, and ends with Done", () => {
    expect(getReturnKey(fields, "title")).toBe("next");
    expect(getReturnKey(fields, "notes")).toBe("default");
    expect(getReturnKey(fields, "amount")).toBe("done");
    expect(getReturnKey(fields.slice(0, 3), "title")).toBe("done");
  });
});

describe("RecordForm focus", () => {
  const mount = () => {
    const onSubmit = vi.fn();
    render(
      <UIProvider>
        <RecordForm
          schema={z.object({
            title: z.string(),
            code: z.string(),
            urgent: z.boolean(),
            amount: z.string(),
          })}
          fields={[
            { name: "title", label: "Title", type: "text" },
            { name: "code", label: "Code", type: "text", disabled: true },
            { name: "urgent", label: "Urgent", type: "switch" },
            { name: "amount", label: "Amount", type: "text" },
          ]}
          onSubmit={onSubmit}
        />
      </UIProvider>,
    );
    const input = (name: string) => {
      const found = document.querySelector<HTMLInputElement>(
        `[data-testid="field-${name}"]`,
      );
      if (!found) throw new Error("Not found");
      return found;
    };
    return { input, onSubmit };
  };

  it("moves Next, Next, Done on a phone", async () => {
    setWindowWidth(390);
    const { input, onSubmit } = mount();
    expect(input("title").getAttribute("enterkeyhint")).toBe("next");
    expect(input("amount").getAttribute("enterkeyhint")).toBe("done");
    act(() => input("title").focus());
    pressKey("Enter", input("title"));
    expect(document.activeElement).toBe(input("amount"));
    expect(onSubmit).not.toHaveBeenCalled();
    await act(async () => pressKey("Enter", input("amount")));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("keeps Enter as submit with a real keyboard", async () => {
    const { input, onSubmit } = mount();
    act(() => input("title").focus());
    await act(async () => pressKey("Enter", input("title")));
    expect(document.activeElement).not.toBe(input("amount"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe("KeyboardToolbar", () => {
  it("offers Previous, Next and Done, and stops at the ends", () => {
    const calls: string[] = [];
    render(
      <UIProvider>
        <KeyboardToolbarBar
          id="bar"
          onPrevious={() => calls.push("previous")}
          onNext={() => calls.push("next")}
          onDone={() => calls.push("done")}
          canGoPrevious={false}
        />
      </UIProvider>,
    );
    for (const label of ["Previous field", "Next field", "Done"])
      press(document.querySelector(`[aria-label="${label}"]`));
    expect(calls).toEqual(["next", "done"]);
  });
});

describe("keyboard space", () => {
  it("lifts a box by what the keyboard covers", () => {
    const keyboard = { screenY: 500, height: 344 };
    expect(getKeyboardLift(844, keyboard)).toBe(344);
    // A tab bar below, or Android shrinking the window, leaves less to cover.
    expect(getKeyboardLift(760, keyboard)).toBe(260);
    expect(getKeyboardLift(500, keyboard)).toBe(0);
    expect(getKeyboardLift(844, { screenY: 0, height: 300 })).toBe(300);
  });

  it("adds the bottom safe area once", () => {
    render(
      <UIProvider>
        <SafeAreaInsetsContext.Provider
          value={{ top: 0, right: 0, bottom: 34, left: 0 }}
        >
          <KeyboardSafeView style={{ zIndex: 1 }}>{null}</KeyboardSafeView>
          <KeyboardSafeView
            style={{ zIndex: 2 }}
            footer={null}
            scrollable={false}
          >
            <KeyboardStickyFooter style={{ paddingBottom: 0, zIndex: 3 }}>
              {null}
            </KeyboardStickyFooter>
          </KeyboardSafeView>
        </SafeAreaInsetsContext.Provider>
      </UIProvider>,
    );
    const paddings = [1, 2, 3].map((zIndex) => {
      const box = [...document.querySelectorAll("*")].find(
        (element) => getComputedStyle(element).zIndex === String(zIndex),
      );
      return box && getComputedStyle(box).paddingBottom;
    });
    expect(paddings).toEqual(["34px", "0px", "34px"]);
  });
});
