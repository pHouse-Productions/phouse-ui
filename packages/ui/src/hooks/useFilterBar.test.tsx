// @vitest-environment happy-dom
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { FilterBar, RecordTable, UIProvider, type FilterFacet } from "../index";
import {
  press,
  render,
  renderHook,
  setWindowWidth,
  type,
} from "../testing/render";
import { useFilterBar, type UseFilterBarOptions } from "./useFilterBar";

type Job = { name: string; status: string; tags: string[] };
const jobs: Job[] = [
  { name: "Fan belt", status: "open", tags: ["roof", "urgent"] },
  { name: "Dock leveler", status: "done", tags: ["yard"] },
  { name: "Roof drain", status: "hold", tags: ["roof"] },
];
const facets: FilterFacet<Job>[] = [
  {
    key: "status",
    label: "Status",
    options: [
      { value: "open", label: "Open" },
      { value: "hold", label: "On hold" },
      { value: "done", label: "Done" },
    ],
    value: (job) => job.status,
  },
  {
    key: "tags",
    label: "Tags",
    multiple: true,
    options: [
      { value: "roof", label: "Roof" },
      { value: "yard", label: "Yard" },
      { value: "urgent", label: "Urgent" },
    ],
    value: (job) => job.tags,
  },
];
const setup = (overrides: Partial<UseFilterBarOptions<Job>> = {}) =>
  renderHook(useFilterBar<Job>, {
    facets,
    searchText: (job) => job.name,
    ...overrides,
  });

describe("useFilterBar", () => {
  it("swaps a single choice and collects several", () => {
    const bar = setup();
    act(() => bar.current.toggleFacetValue("status", "open"));
    act(() => bar.current.toggleFacetValue("status", "hold"));
    act(() => bar.current.toggleFacetValue("tags", "yard"));
    act(() => bar.current.toggleFacetValue("tags", "roof"));
    expect(bar.current.selection).toEqual({
      status: ["hold"],
      tags: ["yard", "roof"],
    });
    expect(bar.current.activeCount).toBe(3);
    expect(bar.current.isSelected("tags", "yard")).toBe(true);
    act(() => bar.current.toggleFacetValue("status", "hold"));
    expect(bar.current.selection).toEqual({ tags: ["yard", "roof"] });
  });

  it("describes chips in the listed order and removes one", () => {
    const bar = setup({
      defaultSelection: { tags: ["yard", "roof"], status: ["hold"] },
    });
    expect(bar.current.chips.map(({ label }) => label)).toEqual([
      "Status: On hold",
      "Tags: Roof",
      "Tags: Yard",
    ]);
    act(() => bar.current.removeFilter({ facetKey: "tags", value: "roof" }));
    expect(bar.current.selection).toEqual({ status: ["hold"], tags: ["yard"] });
  });

  it("matches every facet, any value in it, and every search word", () => {
    const bar = setup();
    act(() => bar.current.setFacet("tags", ["yard", "urgent"]));
    expect(bar.current.filterRows(jobs).map(({ name }) => name)).toEqual([
      "Fan belt",
      "Dock leveler",
    ]);
    act(() => bar.current.setFacet("status", "open"));
    expect(bar.current.filterRows(jobs)).toEqual([jobs[0]]);
    act(() => bar.current.setSearch("belt FAN"));
    expect(bar.current.filterRows(jobs)).toEqual([jobs[0]]);
    act(() => bar.current.setSearch("drain"));
    expect(bar.current.filterRows(jobs)).toEqual([]);
    act(() => bar.current.setFacet("status", null));
    expect(bar.current.selection).toEqual({ tags: ["yard", "urgent"] });
  });

  it("clears the search and the filters together", () => {
    const bar = setup({
      defaultSearch: "roof",
      defaultSelection: { status: ["hold"] },
    });
    expect(bar.current.isActive).toBe(true);
    act(() => bar.current.clearAll());
    expect(bar.current).toMatchObject({
      search: "",
      selection: {},
      chips: [],
      activeCount: 0,
      isActive: false,
    });
    expect(bar.current.filterRows(jobs)).toEqual(jobs);
  });

  it("reports changes when the owner controls it", () => {
    const onSelectionChange = vi.fn();
    const bar = setup({ selection: {}, onSelectionChange });
    act(() => bar.current.toggleFacetValue("status", "open"));
    expect(onSelectionChange).toHaveBeenCalledWith({ status: ["open"] });
    expect(bar.current.selection).toEqual({});
  });
});

describe("FilterBar over a RecordTable", () => {
  const Jobs = () => {
    const filters = useFilterBar({ facets });
    return (
      <UIProvider>
        <FilterBar filters={filters} />
        <RecordTable
          aria-label="Jobs"
          rows={jobs}
          columns={[{ key: "name", header: "Name", value: (job) => job.name }]}
          getRowId={(job) => job.name}
          filterState={filters}
        />
      </UIProvider>
    );
  };
  const byTestId = (id: string) =>
    document.querySelector(`[data-testid="${id}"]`);
  const byLabel = (label: string) =>
    document.querySelector(`[aria-label="${label}"]`);
  const summary = () => byTestId("record-summary")?.textContent;

  it("shares its search and filters", async () => {
    render(<Jobs />);
    expect(byTestId("record-search")).toBeNull();
    type(byTestId("filter-search"), "roof");
    expect(summary()).toBe("1 of 3 records");
    type(byTestId("filter-search"), "");

    press(byTestId("filter-status"));
    // The popover measures its anchor on the next tick.
    await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
    press(byLabel("Done"));
    expect(summary()).toBe("1 of 3 records");
    press(byTestId("filter-status-clear"));
    expect(summary()).toBe("3 records");
  });

  it("puts every filter in one tray on a phone", () => {
    setWindowWidth(390);
    render(<Jobs />);
    expect(byTestId("filter-status")).toBeNull();
    press(byTestId("filter-tray-open"));
    press(byTestId("filter-row-status"));
    // One choice is the whole task, so it leads back to the filters.
    press(byLabel("On hold"));
    press(byTestId("filter-row-tags"));
    press(byLabel("Roof"));
    expect(byTestId("filter-tray-open")?.textContent).toBe("2");
    expect(summary()).toBe("1 of 3 records");
    press(byTestId("filter-clear"));
    expect(byTestId("filter-tray-open")?.textContent).toBe("");
  });
});
