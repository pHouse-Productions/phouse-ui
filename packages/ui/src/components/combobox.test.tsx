// @vitest-environment happy-dom
import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Combobox,
  UIProvider,
  pruneValues,
  type ComboboxBehavior,
  type SelectOption,
} from "../index";
import { getRole, getTestId, queryTestId, wait } from "../testing/queries";
import {
  focus,
  press,
  pressKey,
  render,
  setWindowWidth,
  type,
} from "../testing/render";

const option = (value: string): SelectOption => ({
  value,
  label: value.toUpperCase(),
});
const all = ["ana", "ben", "cleo"].map(option);

type Behavior = ComboboxBehavior & { fieldError?: string };
const mountMany = (props: Behavior, initial: string[] = []) => {
  const onValueChange = vi.fn();
  const Host = (more: Behavior) => {
    const [value, setValue] = useState<readonly string[]>(initial);
    return (
      <UIProvider>
        <Combobox
          multiple
          label="Crew"
          testID="crew"
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
          {...props}
          {...more}
        />
      </UIProvider>
    );
  };
  const view = render(<Host />);
  return {
    onValueChange,
    update: (more: Behavior) => view.rerender(<Host {...more} />),
  };
};
const open = async () => {
  focus(getTestId("crew"));
  press(getTestId("crew"));
  await wait();
};
const search = () => {
  const input = document.querySelector("input");
  if (!input) throw new Error("There is no search field.");
  return input;
};
const options = () =>
  [...document.querySelectorAll('[role="option"]')].map((item) =>
    item.getAttribute("aria-label"),
  );
const chips = () =>
  [...document.querySelectorAll('[aria-label^="Remove "]')].map((chip) =>
    chip.getAttribute("aria-label"),
  );
const text = () => document.body.textContent ?? "";

describe("a combobox with its own options", () => {
  it("adds and removes picks, and stays open", async () => {
    const { onValueChange } = mountMany({ options: all });
    await open();
    expect(
      document.querySelector('[role="listbox"]')?.ariaMultiSelectable ??
        document
          .querySelector('[role="listbox"]')
          ?.getAttribute("aria-multiselectable"),
    ).toBe("true");
    press(getRole("option", "BEN"));
    press(getRole("option", "ANA"));
    expect(onValueChange).toHaveBeenLastCalledWith(["ben", "ana"]);
    expect(chips()).toEqual(["Remove BEN", "Remove ANA"]);
    press(getRole("option", "BEN"));
    expect(chips()).toEqual(["Remove ANA"]);
    expect(document.querySelector("button button")).toBeNull();
  });

  it("works from the keyboard", async () => {
    const { onValueChange } = mountMany({ options: all });
    await open();
    type(search(), "e");
    expect(options()).toEqual(["BEN", "CLEO"]);
    pressKey("End", search());
    pressKey("Enter", search());
    expect(onValueChange).toHaveBeenLastCalledWith(["cleo"]);
    pressKey("Home", search());
    pressKey("Enter", search());
    expect(onValueChange).toHaveBeenLastCalledWith(["cleo", "ben"]);
    // Backspace edits text first, then removes the last pick.
    pressKey("Backspace", search());
    expect(onValueChange).toHaveBeenCalledTimes(2);
    type(search(), "");
    pressKey("Backspace", search());
    expect(onValueChange).toHaveBeenLastCalledWith(["cleo"]);
    pressKey("Escape", search());
    expect(document.activeElement).toBe(getTestId("crew"));
    expect(queryTestId("picker-popover")).toBeNull();
  });

  it("picks one and closes", async () => {
    const onValueChange = vi.fn();
    render(
      <UIProvider>
        <Combobox
          testID="crew"
          options={all}
          value={null}
          onValueChange={onValueChange}
        />
      </UIProvider>,
    );
    await open();
    press(getRole("option", "ANA"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("ana");
    expect(document.activeElement).toBe(getTestId("crew"));
  });

  it("opens in a sheet on a phone", async () => {
    setWindowWidth(390);
    const { onValueChange } = mountMany({ options: all });
    await open();
    expect(queryTestId("bottom-sheet")).not.toBeNull();
    press(getRole("option", "ANA"));
    expect(onValueChange).toHaveBeenLastCalledWith(["ana"]);
  });

  it("drops picks that no longer fit, and says which", () => {
    expect(pruneValues(["a", "b"], ["b"])).toEqual({
      kept: ["b"],
      removed: ["a"],
    });
    const onPruneInvalid = vi.fn();
    const { onValueChange, update } = mountMany(
      { options: all, onPruneInvalid },
      ["ana", "ben"],
    );
    expect(onPruneInvalid).not.toHaveBeenCalled();
    update({ validValues: ["ben"] });
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(["ben"]);
    expect(onPruneInvalid).toHaveBeenCalledExactlyOnceWith(["ana"]);
  });
});

describe("a combobox with a search", () => {
  /** A server whose answers arrive when the test says so. */
  const slowServer = () => {
    const calls = new Map<
      string,
      { signal: AbortSignal; answer: (found: SelectOption[]) => Promise<void> }
    >();
    const searchFn = vi.fn(
      (query: string, { signal }: { signal: AbortSignal }) =>
        new Promise<readonly SelectOption[]>((resolve) => {
          calls.set(query, {
            signal,
            answer: (found) => act(async () => resolve(found)),
          });
        }),
    );
    const call = (query: string) => {
      const found = calls.get(query);
      if (!found) throw new Error(`"${query}" was never searched for.`);
      return found;
    };
    return { searchFn, call };
  };

  it("ignores a slow answer that arrives after a newer one", async () => {
    const { searchFn, call } = slowServer();
    mountMany({ searchFn, searchDebounceMs: 0 });
    await open();
    type(search(), "a");
    type(search(), "an");
    expect(call("a").signal.aborted).toBe(true);
    await call("an").answer([option("ana")]);
    await call("a").answer([option("wrong")]);
    expect(options()).toEqual(["ANA"]);
    expect(search().value).toBe("an");
  });

  it("waits for a pause in typing", async () => {
    const { searchFn } = slowServer();
    mountMany({ searchFn, searchDebounceMs: 20 });
    await open();
    type(search(), "a");
    type(search(), "an");
    await wait(40);
    expect(searchFn.mock.calls.map(([query]) => query)).toEqual(["", "an"]);
  });

  it("keeps the names of picks the next search does not return", async () => {
    const { searchFn, call } = slowServer();
    mountMany(
      { searchFn, searchDebounceMs: 0, selectedOptions: [option("zoe")] },
      ["zoe"],
    );
    await open();
    await call("").answer(all);
    press(getRole("option", "ANA"));
    type(search(), "b");
    await call("b").answer([option("ben")]);
    expect(options()).toEqual(["BEN"]);
    expect(chips()).toEqual(["Remove ZOE", "Remove ANA"]);
  });

  it("offers a retry when a search fails", async () => {
    const searchFn = vi
      .fn<(query: string) => Promise<readonly SelectOption[]>>()
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValue(all);
    mountMany({ searchFn, searchDebounceMs: 0 });
    await open();
    expect(text()).toContain("Offline");
    await act(async () => press(getRole("button", "Try again")));
    expect(options()).toEqual(["ANA", "BEN", "CLEO"]);
  });
});

describe("creating from a combobox", () => {
  it("creates once, shows problems, and clears the text", async () => {
    let settle: (error?: Error) => void = () => {};
    const onCreate = vi.fn(
      () =>
        new Promise<void>((resolve, reject) => {
          settle = (error) => (error ? reject(error) : resolve());
        }),
    );
    mountMany({ options: all, onCreate });
    await open();
    type(search(), " ANA ");
    expect(queryTestId("combobox-create")).toBeNull();
    type(search(), "Dee");
    expect(getTestId("combobox-create").textContent).toBe("Create “Dee”");
    pressKey("Enter", search());
    pressKey("Enter", search());
    expect(onCreate).toHaveBeenCalledExactlyOnceWith("Dee");
    expect(getTestId("combobox-create").getAttribute("aria-busy")).toBe("true");
    await act(async () => settle(new Error("Name taken")));
    expect(text()).toContain("Name taken");
    expect(search().value).toBe("Dee");
    press(getTestId("combobox-create"));
    await act(async () => settle());
    expect(onCreate).toHaveBeenCalledTimes(2);
    expect(search().value).toBe("");
    expect(text()).not.toContain("Name taken");
  });
});
