// @vitest-environment happy-dom
import { act, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { describe, expect, it, vi } from "vitest";
import {
  FilterBar,
  RecordTable,
  Text,
  UIProvider,
  useFilterBar,
  type FacetSelection,
  type FilterBarProps,
  type FilterFacet,
  type FilterOption,
} from "../index";
import { hermesMissing, removeGlobals } from "../testing/globals";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import {
  press,
  pressKey,
  render,
  renderHook,
  reportWidth,
  setWindowWidth,
  type,
} from "../testing/render";
import { useSearchText } from "./FilterSearch";

type Job = { status: string; person: string; due: string };
const people: FilterOption[] = ["Ana", "Ben", "Cho"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));
const facets: FilterFacet<Job>[] = [
  {
    key: "status",
    label: "Status",
    multiple: true,
    options: ["Open", "Held", "Late"].map((label) => ({
      value: label.toLowerCase(),
      label,
    })),
    value: (job) => job.status,
  },
  {
    key: "person",
    label: "Person",
    type: "async",
    multiple: true,
    searchDebounceMs: 0,
    searchFn: async (query) =>
      people.filter(({ label }) => label.toLowerCase().includes(query)),
    value: (job) => job.person,
  },
  {
    key: "due",
    label: "Due",
    type: "dateRange",
    today: "2026-03-12",
    value: (job) => job.due,
  },
];

type Look = Pick<
  FilterBarProps<Job>,
  "presentation" | "activeFilters" | "resultCount"
>;
const mount = (look: Look = {}, initial: FacetSelection = {}) => {
  const seen: { selection: FacetSelection } = { selection: initial };
  const Host = () => {
    const filters = useFilterBar<Job>({
      facets,
      defaultSelection: initial,
      onSelectionChange: (selection) => {
        seen.selection = selection;
      },
    });
    return (
      <UIProvider>
        <FilterBar filters={filters} {...look} />
      </UIProvider>
    );
  };
  render(<Host />);
  return seen;
};
const open = async (id: string) => {
  press(getTestId(id));
  await wait();
};
const inside = (id: string) => getTestId(id).querySelector("input");

describe("chips on a wide screen", () => {
  it("counts what is on, and clears it on the chip", async () => {
    const seen = mount();
    await open("filter-status");
    press(getRole("option", "Held"));
    press(getRole("option", "Late"));
    expect(seen.selection).toEqual({ status: ["held", "late"] });
    expect(getTestId("filter-status").textContent).toBe("Status: Held+1");
    press(getTestId("filter-status-clear"));
    expect(seen.selection).toEqual({});
  });

  it("keeps the names of people that the next search drops", async () => {
    mount({ activeFilters: "chips" });
    await open("filter-person");
    press(getRole("option", "Ana"));
    type(inside("filter-popover"), "b");
    await wait();
    press(getRole("option", "Ben"));
    expect(getTestId("filter-person").textContent).toBe("Person: Ana+1");
    pressKey("Escape");
    await wait(300);
    expect(
      [...document.querySelectorAll('[aria-label^="Remove filter"]')].map(
        ({ textContent }) => textContent,
      ),
    ).toEqual(["Person: Ana", "Person: Ben"]);
  });

  it("names a quick range on its chip and clears it", async () => {
    const seen = mount();
    await open("filter-due");
    press(getRole("button", "Last 7 days"));
    expect(getTestId("filter-due").textContent).toBe("Due: Last 7 days");
    press(getRole("button", "Clear due filter"));
    expect(seen.selection).toEqual({});
  });

  it("shows what is on once, with Clear all and no line of chips", () => {
    const seen = mount({}, { status: ["open"] });
    expect(queryTestId("filter-status-clear")).not.toBeNull();
    expect(document.querySelector('[aria-label="Active filters"]')).toBeNull();
    press(getTestId("filter-clear"));
    expect(seen.selection).toEqual({});
  });
});

describe("lists of options", () => {
  const listOf = (count: number, searchable?: boolean) => {
    const options = Array.from({ length: count }, (_, index) => ({
      value: `v${index}`,
      label: `Site ${index}`,
    }));
    const Host = () => {
      const filters = useFilterBar<Job>({
        facets: [
          {
            key: "site",
            label: "Site",
            multiple: true,
            options,
            searchable,
            value: () => [],
          },
        ],
      });
      return (
        <UIProvider>
          <FilterBar filters={filters} />
        </UIProvider>
      );
    };
    render(<Host />);
  };

  it.each([
    [7, undefined, false],
    [8, undefined, true],
    [3, true, true],
    [20, false, false],
  ])(
    "with %i options and searchable=%s, has a search: %s",
    async (count, searchable, hasSearch) => {
      listOf(count, searchable);
      await open("filter-site");
      const popover = getTestId("filter-popover");
      expect(popover.querySelector("input") !== null).toBe(hasSearch);
      if (!hasSearch) expect(popover.textContent).not.toContain("None");
    },
  );

  it("always searches options that come from a server", async () => {
    mount();
    await open("filter-person");
    expect(inside("filter-popover")).not.toBeNull();
  });
});

describe("the toolbar's own width", () => {
  it.each([
    [1000, "Status", "Person: ana"],
    [420, "", "1"],
  ])("at %i in a 1280 window, chips say “%s” and “%s”", async (...row) => {
    const [width, status, person] = row;
    mount({}, { person: ["ana"] });
    reportWidth(getTestId("filter-toolbar"), width);
    await wait();
    expect(getTestId("filter-status").textContent).toBe(status);
    expect(getTestId("filter-person").textContent).toBe(person);
    // A short chip still tells a screen reader its name.
    expect(getTestId("filter-status").getAttribute("aria-label")).toContain(
      "Status",
    );
  });
});

describe("pills", () => {
  it.each([1280, 390])("lays plain options out at %i", (width) => {
    setWindowWidth(width);
    const seen = mount({ presentation: "pills" });
    expect(queryTestId("filter-tray-open")).toBeNull();
    expect(queryTestId("filter-status")).toBeNull();
    expect(queryTestId("filter-person")).not.toBeNull();
    press(getRole("button", "Open"));
    press(getRole("button", "Held"));
    expect(seen.selection).toEqual({ status: ["open", "held"] });
    press(getRole("button", "Open"));
    expect(seen.selection).toEqual({ status: ["held"] });
    press(getRole("button", "All"));
    expect(seen.selection).toEqual({});
  });
});

describe("the tray on a phone", () => {
  const showTray = async (look?: Look, initial?: FacetSelection) => {
    setWindowWidth(390);
    const seen = mount(look, initial);
    await open("filter-tray-open");
    return seen;
  };
  const row = (key: string) =>
    getTestId(`filter-row-${key}`).getAttribute("aria-label");

  it("counts what is on, and lists every filter with its value", async () => {
    await showTray(undefined, {
      status: ["open", "late"],
      due: ["2026-03-06..2026-03-12"],
    });
    const button = getTestId("filter-tray-open");
    expect(button.textContent).toBe("3");
    expect(button.getAttribute("aria-label")).toBe("Filters, 3 active");
    expect(row("status")).toBe("Status: Open, Late");
    expect(row("person")).toBe("Person: any");
    expect(row("due")).toBe("Due: Last 7 days");
  });

  it("drills in and back, clears all and is done", async () => {
    const seen = await showTray({ resultCount: 1 });
    await open("filter-row-status");
    expect(document.activeElement).toBe(getTestId("filter-tray-back"));
    expect(queryTestId("filter-row-due")).toBeNull();
    press(getRole("option", "Open"));
    press(getRole("option", "Held"));
    press(getTestId("filter-tray-back"));
    expect(row("status")).toBe("Status: Open, Held");
    expect(document.activeElement).toBe(getTestId("filter-row-status"));

    await open("filter-row-due");
    press(getRole("button", "Last 7 days"));
    expect(seen.selection["due"]).toHaveLength(1);
    press(getTestId("filter-tray-clear"));
    expect(seen.selection).toEqual({});
    expect(getTestId("filter-tray-done").textContent).toBe("Show 1 record");
    press(getTestId("filter-tray-done"));
    await wait(400);
    expect(queryTestId("bottom-sheet")).toBeNull();
    await open("filter-tray-open");
    expect(queryTestId("filter-row-due")).not.toBeNull();
  });

  it("goes back with Escape before it closes", async () => {
    await showTray();
    await open("filter-row-due");
    pressKey("Escape");
    expect(queryTestId("filter-row-due")).not.toBeNull();
    pressKey("Escape");
    await wait(400);
    expect(queryTestId("bottom-sheet")).toBeNull();
  });

  it("searches a server, and keeps the picks across searches", async () => {
    await showTray();
    await open("filter-row-person");
    press(getRole("option", "Ana"));
    type(inside("bottom-sheet"), "c");
    await wait();
    expect(getRole("option", "Ana").getAttribute("aria-selected")).toBe("true");
    press(getRole("option", "Cho"));
    press(getTestId("filter-tray-back"));
    expect(row("person")).toBe("Person: Ana, Cho");
  });

  it.each(["ios", "web"] as const)(
    "drills in on %s without the browser's globals",
    async (os) => {
      setWindowWidth(390);
      mount();
      Platform.OS = os;
      removeGlobals(...hermesMissing);
      press(getTestId("filter-tray-open"));
      press(getTestId("filter-row-status"));
      press(getTestId("filter-tray-back"));
      vi.unstubAllGlobals();
      await wait();
      expect(row("status")).toBe("Status: any");
    },
  );
});

describe("the search field over slow state", () => {
  const setup = (debounceMs = 0) => {
    const onChange = vi.fn();
    const props = { value: "", onChange, debounceMs, clearCount: 0 };
    const field = renderHook(useSearchText, props);
    return {
      onChange,
      text: () => field.current[0],
      type: (text: string) => act(() => field.current[1](text)),
      arrive: (value: string, clearCount = 0) =>
        field.rerender({ ...props, value, clearCount }),
    };
  };

  it("ignores its own values that come back late", () => {
    const field = setup();
    for (const text of ["r", "ro", "r", "ro", "roo"]) field.type(text);
    for (const late of ["r", "ro", "r", "ro"]) {
      field.arrive(late);
      expect(field.text()).toBe("roo");
    }
    field.arrive("roo");
    expect(field.text()).toBe("roo");
  });

  it("shows a value from outside, such as after going back", () => {
    const field = setup();
    field.type("roof");
    field.arrive("roof");
    field.arrive("yard");
    expect(field.text()).toBe("yard");
    field.arrive("roof");
    expect(field.text()).toBe("roof");
  });

  it("waits for a pause, trims, and clears at once", async () => {
    const field = setup(20);
    field.type("ro");
    field.type("roof ");
    expect(field.onChange).not.toHaveBeenCalled();
    await wait(40);
    expect(field.onChange).toHaveBeenCalledExactlyOnceWith("roof");
    expect(field.text()).toBe("roof ");
    field.type("");
    expect(field.onChange).toHaveBeenLastCalledWith("");
  });

  it("drops text it has not sent when everything is cleared", async () => {
    const field = setup(20);
    field.type("ro");
    field.arrive("", 1);
    expect(field.text()).toBe("");
    await wait(40);
    expect(field.onChange).not.toHaveBeenCalled();
  });

  it("keeps up in a FilterBar whose owner answers late", async () => {
    const Host = () => {
      const [search, setSearch] = useState("");
      return (
        <UIProvider>
          <FilterBar
            facets={[]}
            search={search}
            onSearchChange={(next) => setTimeout(() => setSearch(next), 20)}
          />
        </UIProvider>
      );
    };
    render(<Host />);
    const field = getTestId("filter-search");
    type(field, "d");
    await wait(10);
    type(field, "do");
    await wait(15);
    expect(field).toHaveProperty("value", "do");
    await wait(30);
    expect(field).toHaveProperty("value", "do");
  });
});

describe("a filter with a defaultValue", () => {
  type Item = { status: string };
  const status: FilterFacet<Item> = {
    key: "status",
    label: "Status",
    defaultValue: "active",
    options: [
      { value: "active", label: "Active" },
      { value: "closed", label: "Closed" },
      { value: "all", label: "Everything" },
    ],
    value: (item) => [item.status, "all"],
  };
  const items: Item[] = [{ status: "active" }, { status: "closed" }];
  const show = (props: Partial<FilterBarProps<Item>> = {}) => {
    const seen: { state?: ReturnType<typeof useFilterBar<Item>> } = {};
    const Host = () => {
      const filters = useFilterBar<Item>({ facets: [status] });
      seen.state = filters;
      return (
        <UIProvider reducedMotion>
          <FilterBar {...(props as object)} filters={filters} />
        </UIProvider>
      );
    };
    render(<Host />);
    return () => {
      if (!seen.state) throw new Error("Nothing rendered.");
      return seen.state;
    };
  };

  it("filters from the start without counting as active", async () => {
    const state = show();
    expect(state().filterRows(items)).toEqual([{ status: "active" }]);
    expect(state().activeCount).toBe(0);
    expect(state().isActive).toBe(false);
    expect(getTestId("filter-status").textContent).toBe("Status: Active");
    expect(queryTestId("filter-status-clear")).toBeNull();
    expect(queryTestId("filter-clear")).toBeNull();

    await open("filter-status");
    press(getRole("option", "Everything"));
    expect(state().filterRows(items)).toHaveLength(2);
    expect(state().activeCount).toBe(1);
    press(getTestId("filter-status-clear"));
    expect(state().selection).toEqual({ status: ["active"] });
  });

  it("clears back to it from every way out", () => {
    const state = show();
    const close = () => act(() => state().setFacet("status", "closed"));
    for (const clear of [
      () => state().clearAll(),
      () => state().setFacet("status", null),
      () => state().toggleFacetValue("status", "closed"),
      () => state().removeFilter({ facetKey: "status", value: "closed" }),
    ]) {
      close();
      expect(state().activeCount).toBe(1);
      act(clear);
      expect(state().selection).toEqual({ status: ["active"] });
    }
  });

  it("has no count on the phone's button, and no All pill", () => {
    setWindowWidth(390);
    show();
    expect(getTestId("filter-tray-open").getAttribute("aria-label")).toBe(
      "Filters",
    );
    show({ presentation: "pills" });
    expect(getRole("button", "Active").getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(queryRole("button", "All")).toBeUndefined();
  });

  it("survives a table that clears its server state too", () => {
    const Host = () => {
      const [selection, setSelection] = useState<FacetSelection>({
        status: ["closed"],
      });
      const filters = useFilterBar<Item>({
        facets: [status],
        selection,
        onSelectionChange: setSelection,
      });
      return (
        <UIProvider reducedMotion>
          <FilterBar filters={filters} />
          <RecordTable
            aria-label="Items"
            mode="server"
            rows={[] as Item[]}
            columns={[
              { key: "s", header: "S", value: (item: Item) => item.status },
            ]}
            getRowId={(item) => item.status}
            filterState={filters}
            onResetFilters={() => setSelection({})}
          />
        </UIProvider>
      );
    };
    render(<Host />);
    press(getRole("button", "Clear search and filters"));
    expect(getTestId("filter-status").textContent).toBe("Status: Active");
  });
});

describe("toolbar actions", () => {
  it.each([1280, 390])("sit last in the toolbar at %ipx", (width) => {
    setWindowWidth(width);
    const bar = (actions?: ReactNode) => (
      <UIProvider>
        <FilterBar<Job> facets={facets} actions={actions} />
      </UIProvider>
    );
    const { rerender } = render(bar());
    expect(queryTestId("filter-actions")).toBeNull();
    rerender(bar(<Text>New job</Text>));
    expect(getTestId("filter-toolbar").lastElementChild).toBe(
      getTestId("filter-actions"),
    );
  });
});
