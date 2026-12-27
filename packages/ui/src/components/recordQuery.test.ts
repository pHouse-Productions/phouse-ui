import { describe, expect, it } from "vitest";
import {
  filterRows,
  queryRows,
  searchRows,
  sortRows,
  toggleSort,
  type QueryColumn,
  type RecordFilter,
} from "./recordQuery";

type Row = {
  id: string;
  site: string | null;
  amount: number | null;
  due: string | Date | null;
  status: string;
};

const rows: Row[] = [
  {
    id: "R-10",
    site: "harbor Point",
    amount: 900,
    due: "2026-03-01",
    status: "open",
  },
  {
    id: "R-2",
    site: "Alder Yard",
    amount: 12400,
    due: new Date("2026-01-15"),
    status: "done",
  },
  { id: "R-1", site: null, amount: null, due: null, status: "open" },
  {
    id: "R-3",
    site: "Mill Row",
    amount: 75.5,
    due: "2025-12-31",
    status: "open",
  },
];

const id: QueryColumn<Row> = { key: "id", value: (row) => row.id };
const site: QueryColumn<Row> = { key: "site", value: (row) => row.site };
const amount: QueryColumn<Row> = {
  key: "amount",
  type: "number",
  value: (row) => row.amount,
  format: (row) => row.amount?.toLocaleString("en-US") ?? "",
};
const due: QueryColumn<Row> = {
  key: "due",
  type: "date",
  value: (row) => row.due,
};
const status: QueryColumn<Row> = {
  key: "status",
  value: (row) => row.status,
  searchable: false,
};
const columns = [id, site, amount, due, status];
const statusFilter: RecordFilter<Row> = {
  key: "status",
  label: "Status",
  options: [
    { value: "open", label: "Open" },
    { value: "done", label: "Done" },
  ],
  value: (row) => row.status,
};
const ids = (result: Row[]) => result.map((row) => row.id);

describe("searchRows", () => {
  it("ignores case and needs every word", () => {
    expect(ids(searchRows(rows, columns, "  HARBOR r-10 "))).toEqual(["R-10"]);
    expect(ids(searchRows(rows, columns, "harbor mill"))).toEqual([]);
  });

  it("matches raw and formatted values", () => {
    expect(ids(searchRows(rows, columns, "12,400"))).toEqual(["R-2"]);
    expect(ids(searchRows(rows, columns, "12400"))).toEqual(["R-2"]);
  });

  it("searches extra text a custom cell shows", () => {
    const withStatus = { ...id, searchText: (row: Row) => row.status };
    expect(ids(searchRows(rows, [withStatus], "done"))).toEqual(["R-2"]);
  });

  it("returns every row for a blank query and skips unsearchable columns", () => {
    expect(searchRows(rows, columns, "  ")).toHaveLength(rows.length);
    expect(searchRows(rows, columns, "done")).toEqual([]);
  });
});

describe("filterRows", () => {
  it("applies a selection and treats null as all", () => {
    expect(ids(filterRows(rows, [statusFilter], { status: "done" }))).toEqual([
      "R-2",
    ]);
    expect(filterRows(rows, [statusFilter], { status: null })).toHaveLength(4);
    expect(filterRows(rows, [statusFilter], {})).toHaveLength(4);
  });
});

describe("sortRows", () => {
  it("sorts numbers by value with empty values last both ways", () => {
    expect(ids(sortRows(rows, amount, "asc"))).toEqual([
      "R-3",
      "R-10",
      "R-2",
      "R-1",
    ]);
    expect(ids(sortRows(rows, amount, "desc"))).toEqual([
      "R-2",
      "R-10",
      "R-3",
      "R-1",
    ]);
  });

  it("sorts text naturally, ignoring case", () => {
    expect(ids(sortRows(rows, id, "asc"))).toEqual([
      "R-1",
      "R-2",
      "R-3",
      "R-10",
    ]);
    expect(ids(sortRows(rows, site, "asc"))).toEqual([
      "R-2",
      "R-10",
      "R-3",
      "R-1",
    ]);
  });

  it("sorts mixed Date objects and ISO strings", () => {
    expect(ids(sortRows(rows, due, "asc"))).toEqual([
      "R-3",
      "R-2",
      "R-10",
      "R-1",
    ]);
    expect(ids(sortRows(rows, due, "desc"))).toEqual([
      "R-10",
      "R-2",
      "R-3",
      "R-1",
    ]);
  });

  it("preserves its input and handles no rows", () => {
    const before = [...rows];
    sortRows(rows, amount, "desc");
    expect(rows).toEqual(before);
    expect(sortRows([], amount, "asc")).toEqual([]);
  });
});

describe("queryRows", () => {
  it("combines search, filter and sort", () => {
    const result = queryRows(rows, {
      columns,
      filters: [statusFilter],
      search: "r-",
      selection: { status: "open" },
      sort: { key: "amount", direction: "desc" },
    });
    expect(ids(result)).toEqual(["R-10", "R-3", "R-1"]);
    expect(
      queryRows(rows, {
        columns,
        filters: [statusFilter],
        search: "alder",
        selection: { status: "open" },
      }),
    ).toEqual([]);
  });

  it("keeps the original order for an unknown sort column", () => {
    const sort = { key: "missing", direction: "asc" } as const;
    expect(queryRows(rows, { columns, sort })).toEqual(rows);
  });
});

describe("toggleSort", () => {
  it("starts ascending, then flips", () => {
    const first = toggleSort(null, "amount");
    expect(first).toEqual({ key: "amount", direction: "asc" });
    const second = toggleSort(first, "amount");
    expect(second.direction).toBe("desc");
    expect(toggleSort(second, "amount").direction).toBe("asc");
    expect(toggleSort(second, "id")).toEqual({ key: "id", direction: "asc" });
  });
});
