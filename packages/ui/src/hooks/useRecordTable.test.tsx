// @vitest-environment happy-dom
import { act } from "react";
import { describe, expect, it } from "vitest";
import type { QueryColumn, RecordFilter } from "../components/recordQuery";
import { renderHook } from "../testing/render";
import { useRecordTable, type UseRecordTableOptions } from "./useRecordTable";

type Job = { id: string; site: string; hours: number | null };
const rows: Job[] = [
  { id: "J-1", site: "Harbor", hours: 12 },
  { id: "J-2", site: "Mill", hours: 3 },
  { id: "J-3", site: "Harbor", hours: null },
  { id: "J-4", site: "Harbor", hours: 7 },
];
const columns: QueryColumn<Job>[] = [
  { key: "id", value: (job) => job.id },
  { key: "hours", type: "number", value: (job) => job.hours },
];
const site: RecordFilter<Job> = {
  key: "site",
  label: "Site",
  options: [
    { value: "Harbor", label: "Harbor" },
    { value: "Mill", label: "Mill" },
  ],
  value: (job) => job.site,
};

const setup = (overrides: Partial<UseRecordTableOptions<Job>> = {}) =>
  renderHook((props: UseRecordTableOptions<Job>) => useRecordTable(props), {
    rows,
    columns,
    filters: [site],
    ...overrides,
  });
const ids = (jobs: readonly Job[]) => jobs.map(({ id }) => id);

describe("useRecordTable", () => {
  it("sorts ascending first, then flips, with blanks last", () => {
    const table = setup();
    act(() => table.current.toggleSort("hours"));
    expect(table.current.sort).toEqual({ key: "hours", direction: "asc" });
    expect(ids(table.current.rows)).toEqual(["J-2", "J-4", "J-1", "J-3"]);
    act(() => table.current.toggleSort("hours"));
    expect(ids(table.current.rows)).toEqual(["J-1", "J-4", "J-2", "J-3"]);
  });

  it("combines search and filters, counts them, and resets both", () => {
    const table = setup({ initialSort: { key: "id", direction: "desc" } });
    act(() => table.current.setFilter("site", "Harbor"));
    act(() => table.current.setSearch("7"));
    expect(ids(table.current.rows)).toEqual(["J-4"]);
    expect(table.current).toMatchObject({
      totalCount: 4,
      filteredCount: 1,
      isFiltered: true,
    });
    act(() => table.current.resetFilters());
    expect(table.current).toMatchObject({
      search: "",
      selection: {},
      isFiltered: false,
      sort: { key: "id", direction: "desc" },
    });
    expect(table.current.filteredCount).toBe(4);
  });

  it("counts each filter option as if that filter were off", () => {
    const table = setup();
    act(() => table.current.setFilter("site", "Mill"));
    expect(
      table.current.getFilterOptions(site).map(({ count }) => count),
    ).toEqual([3, 1]);
  });

  it("applies your own predicate and keeps it through a reset", () => {
    const table = setup({ predicate: (job) => job.hours !== null });
    act(() => table.current.resetFilters());
    expect(table.current).toMatchObject({ totalCount: 4, filteredCount: 3 });
  });

  it("loads more rows a page at a time", () => {
    const table = setup({ pageSize: 3 });
    expect(ids(table.current.visibleRows)).toEqual(["J-1", "J-2", "J-3"]);
    expect(table.current.nextPageSize).toBe(1);
    act(() => table.current.loadMore());
    expect(table.current.visibleRows).toHaveLength(4);
    expect(table.current.nextPageSize).toBe(0);
  });
});
