// @vitest-environment happy-dom
import { act, useState } from "react";
import { Platform } from "react-native";
import { describe, expect, it, vi } from "vitest";
import {
  SearchableFilter,
  UIProvider,
  type SearchableFilterProps,
  type SelectOption,
} from "../index";
import { createDeferred } from "../testing/deferred";
import { hermesMissing, removeGlobals } from "../testing/globals";
import { getRole, getTestId, queryTestId, wait } from "../testing/queries";
import {
  focus,
  press,
  pressKey,
  render,
  setWindowWidth,
  type,
} from "../testing/render";

const names = [
  "Alder",
  "Birch",
  "Cedar",
  "Dogwood",
  "Elm",
  "Fir",
  "Ginkgo",
  "Hazel",
];
const trees: SelectOption[] = names.map((label) => ({
  value: label.toLowerCase(),
  label,
}));

type Behavior = Omit<
  SearchableFilterProps,
  "label" | "multiple" | "value" | "onValueChange"
>;
const mount = (behavior: Behavior = {}, initial: string[] = []) => {
  const onValueChange = vi.fn();
  const Host = (props: Behavior) => {
    const [value, setValue] = useState<readonly string[]>(initial);
    return (
      <SearchableFilter
        label="Tree"
        testID="tree"
        options={trees}
        {...props}
        value={value}
        onValueChange={(next, options) => {
          onValueChange(next, options);
          setValue(next);
        }}
      />
    );
  };
  const wrap = (props: Behavior) => (
    <UIProvider>
      <Host {...props} />
    </UIProvider>
  );
  const view = render(wrap(behavior));
  return {
    onValueChange,
    update: (next: Behavior) => view.rerender(wrap(next)),
  };
};

const chip = () => getTestId("tree");
const open = async () => {
  press(chip());
  await wait();
};
const search = () =>
  getTestId(
    queryTestId("bottom-sheet") ? "bottom-sheet" : "filter-popover",
  ).querySelector("input");
const options = () =>
  [...document.querySelectorAll('[role="option"]')].map((item) =>
    item.getAttribute("aria-label"),
  );
const option = (name: string) => getRole("option", name);
const isTicked = (name: string) => option(name).getAttribute("aria-selected");
const highlighted = () => {
  const id = search()?.getAttribute("aria-activedescendant");
  return id && document.getElementById(id)?.getAttribute("aria-label");
};

describe("the chip", () => {
  it.each([
    [[], "Tree", "Tree filter: any"],
    [["elm"], "Tree: Elm", "Tree filter: Elm"],
    [["elm", "fir"], "Tree: Elm+1", "Tree filter: Elm, Fir"],
    [
      ["elm", "fir", "alder", "birch", "cedar"],
      "Tree: Elm+4",
      "Tree filter: Elm, Fir, Alder, 2 more",
    ],
  ])("sums up %j", (value, text, name) => {
    mount({}, value);
    expect(chip().textContent).toBe(text);
    expect(chip().getAttribute("aria-label")).toBe(name);
  });

  it("clears without opening the list, and keeps the focus", async () => {
    const { onValueChange } = mount({}, ["elm", "fir"]);
    press(getRole("button", "Clear tree filter"));
    await wait();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith([], []);
    expect(chip().getAttribute("aria-expanded")).toBe("false");
    expect(queryTestId("filter-popover")).toBeNull();
    expect(queryTestId("tree-clear")).toBeNull();
    expect(document.activeElement).toBe(chip());
  });

  it("does nothing while disabled", async () => {
    mount({ disabled: true }, ["elm"]);
    await open();
    expect(queryTestId("filter-popover")).toBeNull();
    expect(queryTestId("tree-clear")).toBeNull();
  });
});

describe("the list", () => {
  it("ticks several, stays open and passes their names on", async () => {
    const { onValueChange } = mount();
    await open();
    press(option("Birch"));
    press(option("Elm"));
    expect(isTicked("Birch")).toBe("true");
    expect(onValueChange).toHaveBeenLastCalledWith(
      ["birch", "elm"],
      [trees[1], trees[4]],
    );
    press(option("Birch"));
    expect(onValueChange).toHaveBeenLastCalledWith(["elm"], [trees[4]]);
    expect(chip().textContent).toBe("Tree: Elm");
  });

  it("pins the picks when it opens, and never moves one under a press", async () => {
    mount({}, ["fir"]);
    await open();
    expect(options().slice(0, 2)).toEqual(["Fir", "Alder"]);
    press(option("Cedar"));
    press(option("Fir"));
    expect(options().slice(0, 4)).toEqual(["Fir", "Alder", "Birch", "Cedar"]);
    expect(isTicked("Fir")).toBe("false");
    type(search(), "zzz");
    expect(options()).toEqual(["Cedar"]);
    expect(document.body.textContent).toContain("No matches for “zzz”");
    press(option("Cedar"));
    expect(chip().textContent).toBe("Tree");
  });

  it("picks one and closes with multiple off", async () => {
    const onValueChange = vi.fn();
    render(
      <UIProvider>
        <SearchableFilter
          multiple={false}
          label="Tree"
          testID="tree"
          options={trees}
          value="elm"
          onValueChange={onValueChange}
        />
      </UIProvider>,
    );
    await open();
    expect(options()).toEqual(names);
    press(option("Hazel"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("hazel", trees[7]);
    expect(chip().getAttribute("aria-expanded")).toBe("false");
  });

  it("selects all, or all that a search found", async () => {
    mount({ selectAll: true }, ["fir"]);
    await open();
    type(search(), "e");
    press(getRole("button", "Select all"));
    expect(chip().textContent).toBe("Tree: Fir+4"); // Alder, Cedar, Elm, Hazel
    press(getRole("button", "Clear tree search"));
    expect(search()?.value).toBe("");
    press(getRole("button", "Select all"));
    expect(chip().textContent).toBe("Tree: Fir+7");
    press(getTestId("filter-options-clear"));
    expect(chip().textContent).toBe("Tree");
    expect(queryTestId("filter-popover")).not.toBeNull();
  });

  it("offers no search field when told not to, and still takes keys", async () => {
    mount({ searchable: false });
    await open();
    expect(search()).toBeNull();
    const list = document.querySelector('[role="listbox"]');
    if (!list) throw new Error("No list");
    pressKey("ArrowDown", list);
    pressKey(" ", list);
    expect(isTicked("Alder")).toBe("true");
  });

  it("opens in a sheet with Done on a phone", async () => {
    setWindowWidth(390);
    mount();
    await open();
    press(option("Ginkgo"));
    press(getRole("button", "Done"));
    expect(chip().getAttribute("aria-expanded")).toBe("false");
    expect(chip().textContent).toBe("Tree: Ginkgo");
  });
});

describe("the keyboard", () => {
  const key = (name: string) => pressKey(name, search() ?? undefined);

  it("moves with arrows, Home and End, and ticks with Enter and Space", async () => {
    mount();
    focus(chip());
    pressKey("ArrowDown", chip());
    await wait();
    expect(document.activeElement).toBe(search());
    key("ArrowDown");
    key("ArrowDown");
    expect(highlighted()).toBe("Birch");
    key(" ");
    expect(isTicked("Birch")).toBe("true");
    key("End");
    expect(highlighted()).toBe("Hazel");
    key("ArrowDown");
    expect(highlighted()).toBe("Alder");
    key("ArrowUp");
    key("Enter");
    expect(isTicked("Hazel")).toBe("true");
    key("Home");
    expect(highlighted()).toBe("Alder");
    key("Escape");
    await wait(300);
    expect(queryTestId("filter-popover")).toBeNull();
    expect(document.activeElement).toBe(chip());
    expect(chip().textContent).toBe("Tree: Birch+1");
  });

  it("leaves Space to the text until an arrow key", async () => {
    mount();
    await open();
    type(search(), "e");
    key(" ");
    expect(chip().textContent).toBe("Tree");
  });

  it("picks the first match with Enter, never a pin that does not match", async () => {
    mount({}, ["fir"]);
    await open();
    type(search(), "haz");
    expect(options()).toEqual(["Fir", "Hazel"]);
    key("Enter");
    expect(chip().textContent).toBe("Tree: Fir+1");
    type(search(), "zzz");
    key("Enter");
    expect(chip().textContent).toBe("Tree: Fir+1");
  });
});

describe("a server search", () => {
  it("drops a slow answer that arrives after a newer one", async () => {
    const answers = new Map<
      string,
      ReturnType<typeof createDeferred<SelectOption[]>>
    >();
    const signals = new Map<string, AbortSignal>();
    mount({
      options: undefined,
      searchDebounceMs: 0,
      searchFn: (query, { signal }) => {
        const answer = createDeferred<SelectOption[]>();
        answers.set(query, answer);
        signals.set(query, signal);
        return answer.promise;
      },
    });
    await open();
    await answers.get("")?.resolve(trees.slice(0, 3));
    press(option("Birch"));
    type(search(), "e");
    type(search(), "el");
    expect(signals.get("e")?.aborted).toBe(true);
    await answers.get("el")?.resolve([trees[4]!]);
    await answers.get("e")?.resolve([trees[7]!]);
    // The pick stays, with its name, though no answer has it any more.
    expect(options()).toEqual(["Birch", "Elm"]);
    expect(chip().textContent).toBe("Tree: Birch");
    press(option("Birch"));
    expect(chip().textContent).toBe("Tree");
  });

  it("names values from a link, and lets them go", async () => {
    mount(
      {
        options: [],
        onSearchChange: vi.fn(),
        selectedOptions: [{ value: "yew", label: "Yew" }],
      },
      ["yew", "t-99"],
    );
    expect(chip().textContent).toBe("Tree: Yew+1");
    await open();
    expect(options()).toEqual(["Yew", "t-99"]);
    press(option("t-99"));
    expect(chip().textContent).toBe("Tree: Yew");
  });

  it("waits before it asks, and shows loading and errors", async () => {
    const onSearchChange = vi.fn();
    const onRetry = vi.fn();
    const base = { options: [], onSearchChange, onRetry, searchDebounceMs: 20 };
    const { update } = mount(base);
    await open();
    type(search(), "o");
    type(search(), "oa");
    expect(onSearchChange).not.toHaveBeenCalled();
    await wait(40);
    expect(onSearchChange).toHaveBeenCalledExactlyOnceWith("oa");
    update({ ...base, loading: true });
    expect(getTestId("combobox-status").textContent).toBe("Searching");
    update({ ...base, error: "The server is down" });
    expect(getTestId("combobox-status").textContent).toContain("is down");
    press(getRole("button", "Try again"));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("creates what is missing", async () => {
    const onCreate = vi.fn();
    mount({ onCreate });
    await open();
    type(search(), "Oak");
    await act(async () => press(getRole("option", "Create “Oak”")));
    expect(onCreate).toHaveBeenCalledExactlyOnceWith("Oak");
  });
});

it.each(["ios", "web"] as const)(
  "works on %s without the browser's globals",
  async (os) => {
    setWindowWidth(390);
    mount({}, ["elm"]);
    Platform.OS = os;
    removeGlobals(...hermesMissing);
    press(getTestId("tree-clear"));
    expect(chip().textContent).toBe("Tree");
    press(chip());
    vi.unstubAllGlobals();
    await wait();
    expect(options()).toEqual(names);
  },
);

describe("paging", () => {
  const more = () => queryTestId("filter-options-load-more");

  it("is off unless there is more to load", async () => {
    const { update } = mount({ onLoadMore: vi.fn() });
    await open();
    expect(more()).toBeNull();
    update({ hasMore: true });
    expect(more()).toBeNull();
    update({ hasMore: true, onLoadMore: vi.fn() });
    expect(more()?.textContent).toBe("Load more");
  });

  it.each([1280, 390])(
    "asks once at %ipx, after the options",
    async (width) => {
      setWindowWidth(width);
      const onLoadMore = vi.fn();
      const paging = { hasMore: true, onLoadMore, loadMoreLabel: "More trees" };
      const { update } = mount(paging);
      await open();
      expect(more()?.textContent).toBe("More trees");
      // A button is not an option, and its Enter must not pick one.
      expect(more()?.closest('[role="listbox"]')).toBeNull();
      act(() => {
        more()?.click();
        more()?.click();
      });
      expect(onLoadMore).toHaveBeenCalledOnce();

      update({ ...paging, loadingMore: true });
      expect(more()?.getAttribute("aria-busy")).toBe("true");
      press(more());
      expect(onLoadMore).toHaveBeenCalledOnce();

      const oak = { value: "oak", label: "Oak" };
      update({ ...paging, options: [...trees, oak] });
      expect(options()).toContain("Oak");
      press(more());
      expect(onLoadMore).toHaveBeenCalledTimes(2);
    },
  );

  it("stays while a search finds nothing in the loaded options", async () => {
    mount({ hasMore: true, onLoadMore: vi.fn() });
    await open();
    type(search(), "Zelkova");
    expect(options()).toEqual([]);
    expect(more()).not.toBeNull();
  });

  it("waits for a new search and hides behind the first page", async () => {
    const paging = { hasMore: true, onLoadMore: vi.fn(), loading: true };
    const { update } = mount(paging);
    await open();
    expect(more()?.getAttribute("aria-disabled")).toBe("true");
    update({ ...paging, options: [] });
    expect(more()).toBeNull();
  });
});
