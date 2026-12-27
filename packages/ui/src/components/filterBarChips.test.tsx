// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import {
  FilterBar,
  getFilterChips,
  matchesFacets,
  RecordTable,
  UIProvider,
  useFilterBar,
  type FacetSelection,
  type FilterBarProps,
  type FilterFacet,
} from "../index";
import { getTestId, queryTestId, wait } from "../testing/queries";
import { press, render, reportWidth, setWindowWidth } from "../testing/render";

type Job = { id: string; late: boolean };
const names = [
  "Status",
  "Site",
  "Crew lead",
  "Priority",
  "Trade",
  "Supplier",
  "Region",
  "Invoice state",
  "Permit",
];
const late: FilterFacet<Job> = {
  kind: "toggle",
  key: "late",
  label: "Late only",
  value: (job) => job.late,
};
const lists = names.map((label): FilterFacet<Job> => ({
  key: label,
  label,
  multiple: true,
  options: ["One", "Two"].map((name) => ({ value: name, label: name })),
  value: () => "One",
}));
const facets = [...lists, late];

type Look = Omit<FilterBarProps<Job>, "facets" | "filters">;
const mount = (
  look: Look = {},
  initial: FacetSelection = {},
  shown: readonly FilterFacet<Job>[] = facets,
) => {
  const seen = { selection: initial };
  const Host = () => {
    const filters = useFilterBar<Job>({
      facets: shown,
      defaultSelection: initial,
      onSelectionChange: (selection) => {
        seen.selection = selection;
      },
    });
    return (
      <UIProvider reducedMotion>
        <FilterBar filters={filters} {...look} />
        <RecordTable
          aria-label="Jobs"
          rows={[
            { id: "J-1", late: true },
            { id: "J-2", late: false },
          ]}
          columns={[{ key: "id", header: "Id", value: ({ id }) => id }]}
          getRowId={({ id }) => id}
          filterState={filters}
          recordNoun="job"
        />
      </UIProvider>
    );
  };
  render(<Host />);
  return seen;
};
const words = () =>
  facets.map(({ key }) => getTestId(`filter-${key}`).textContent);
const labels = facets.map(({ label }) => label);

describe("ten filters on a wide screen", () => {
  it.each([1200, 900, 640])("keep their words at %ipx and wrap", (width) => {
    mount();
    reportWidth(getTestId("filter-toolbar"), width);
    expect(words()).toEqual(labels);
    expect(getComputedStyle(getTestId("filter-toolbar")).flexWrap).toBe("wrap");
  });

  it("show only icons in a narrow pane, unless told to wrap", () => {
    mount();
    reportWidth(getTestId("filter-toolbar"), 500);
    expect(words().join("")).toBe("");
  });

  it("wrap in a narrow pane with chipLayout wrap", () => {
    mount({ chipLayout: "wrap" });
    reportWidth(getTestId("filter-toolbar"), 500);
    expect(words()).toEqual(labels);
  });

  it("name themselves and their values on hover when compact", () => {
    mount(
      { chipLayout: "compact" },
      { Status: ["One", "Two"], late: ["true"] },
    );
    expect(getTestId("filter-Status").title).toBe("Status: One, Two");
    expect(getTestId("filter-Site").title).toBe("Site: any");
    expect(getTestId("filter-late").title).toBe("Late only: on");
  });

  it("need no tooltip while the words are there", () => {
    mount();
    expect(getTestId("filter-Status").title).toBe("");
    expect(getTestId("filter-late").title).toBe("");
  });
});

describe("a toggle", () => {
  it("filters by itself, and Clear all turns it off", () => {
    const seen = mount();
    expect(queryTestId("filter-clear")).toBeNull();
    press(getTestId("filter-late"));
    expect(seen.selection).toEqual({ late: ["true"] });
    expect(getTestId("filter-late").getAttribute("aria-pressed")).toBe("true");
    expect(document.body.textContent).toContain("1 of 2 jobs");
    press(getTestId("filter-clear"));
    expect(seen.selection).toEqual({});
    expect(getTestId("filter-late").getAttribute("aria-pressed")).toBe("false");
  });

  it("turns off with a second press", () => {
    const seen = mount({}, { late: ["true"] });
    press(getTestId("filter-late"));
    expect(seen.selection).toEqual({});
  });

  it("has a chip with only its name", () => {
    expect(
      getFilterChips(facets, { late: ["true"] }).map(({ label }) => label),
    ).toEqual(["Late only"]);
  });

  it("ignores values it does not know, such as from a link", () => {
    const row = { id: "J-2", late: false };
    expect(matchesFacets(row, [late], { late: ["true"] })).toBe(false);
    expect(matchesFacets(row, [late], { late: ["false"] })).toBe(true);
    expect(getFilterChips([late], { late: ["false"] })).toEqual([]);
  });
});

describe("the phone's filter button", () => {
  const pinned = facets.map((facet) =>
    facet.key === "Status" ? { ...facet, pinned: true } : facet,
  );

  it("has only an icon without a label", () => {
    setWindowWidth(390);
    mount();
    expect(getTestId("filter-tray-open").textContent).toBe("");
    expect(queryTestId("filter-Status")).toBeNull();
    expect(queryTestId("filter-pinned")).toBeNull();
  });

  it("takes a label", () => {
    setWindowWidth(390);
    mount({ trayLabel: "Filters" }, { Site: ["One"] });
    const button = getTestId("filter-tray-open");
    expect(button.textContent).toBe("Filters1");
    expect(button.getAttribute("aria-label")).toBe("Filters, 1 active");
  });

  it("leaves a pinned filter outside, and out of its count", async () => {
    setWindowWidth(390);
    const seen = mount({}, { Status: ["One"] }, pinned);
    expect(getTestId("filter-Status").textContent).toBe("Status: One");
    expect(getTestId("filter-tray-open").textContent).toBe("");
    press(getTestId("filter-tray-open"));
    await wait();
    expect(queryTestId("filter-row-Status")).toBeNull();
    expect(queryTestId("filter-row-Site")).not.toBeNull();
    press(getTestId("filter-tray-clear"));
    expect(seen.selection).toEqual({});
  });

  it("switches a toggle in place", async () => {
    setWindowWidth(390);
    const seen = mount();
    press(getTestId("filter-tray-open"));
    await wait();
    press(getTestId("filter-row-late"));
    expect(seen.selection).toEqual({ late: ["true"] });
    expect(getTestId("filter-row-late").getAttribute("aria-checked")).toBe(
      "true",
    );
    press(getTestId("filter-clear"));
    expect(seen.selection).toEqual({});
  });

  it("does not pin anything on a wide screen", () => {
    mount({}, {}, pinned);
    expect(queryTestId("filter-pinned")).toBeNull();
    expect(getTestId("filter-Status").textContent).toBe("Status");
  });
});
