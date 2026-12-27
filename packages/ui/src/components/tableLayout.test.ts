// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { fitToolbar } from "./filterToolbar";
import type { RecordColumn } from "./recordColumn";
import { getHiddenEnds } from "./ScrollRow";
import { columnFloors, getColumnFloor, getTableLayout } from "./tableLayout";

type Job = { name: string; status: string };
const column = (more: Partial<RecordColumn<Job>> = {}): RecordColumn<Job> => ({
  key: more.header ?? "a",
  header: "A",
  value: (job) => job.name,
  ...more,
});
const rows: Job[] = [{ name: "Fan", status: "Waiting on parts" }];

describe("getColumnFloor", () => {
  it("gives each kind of column room for what it holds", () => {
    const floor = (more: Partial<RecordColumn<Job>>) =>
      getColumnFloor(column(more), { rows });
    expect(floor({ type: "date" })).toBeGreaterThanOrEqual(116);
    expect(floor({ type: "number" })).toBeGreaterThanOrEqual(120);
    expect(floor({ kind: "money" })).toBe(136);
    expect(floor({ kind: "status" })).toBeGreaterThanOrEqual(120);
    expect(getColumnFloor(column(), { rows, isTitle: true })).toBe(200);
  });

  it("falls back to a readable width, even with almost no share", () => {
    expect(getColumnFloor(column({ flex: 0.1 }), {})).toBe(columnFloors.text);
  });

  it("makes room for a long status and a long header", () => {
    const status = column({ kind: "status", value: (job) => job.status });
    expect(getColumnFloor(status, { rows })).toBeGreaterThan(
      columnFloors.status,
    );
    expect(
      getColumnFloor(column({ header: "Expected arrival" }), {}),
    ).toBeGreaterThan(columnFloors.text);
  });

  it("lets a column set its own width", () => {
    expect(getColumnFloor(column({ width: 40, minWidth: 90 }), {})).toBe(40);
    expect(getColumnFloor(column({ minWidth: 90 }), {})).toBe(90);
  });
});

describe("getTableLayout", () => {
  it("adds up floors, gaps, padding and other parts", () => {
    const { columns, minWidth } = getTableLayout({
      columns: [column({ header: "A" }), column({ header: "B", width: 80 })],
      rows,
      gap: 16,
      padding: 32,
      extras: [28],
    });
    expect(columns.get("A")).toEqual({ floor: 200, flex: 1 });
    expect(columns.get("B")).toEqual({ floor: 80, flex: null });
    expect(minWidth).toBe(200 + 80 + 28 + 2 * 16 + 32);
  });
});

describe("a small minWidth", () => {
  it.each([
    ["Code", 64, {}],
    ["Unit", 72, { kind: "status" }],
    ["Hours", 84, { type: "number" }],
  ] as const)("is all that %s needs, at %i", (header, minWidth, rest) => {
    const small = { key: header, header, minWidth, value: () => "", ...rest };
    expect(getColumnFloor(small, {})).toBe(minWidth);
    const { columns } = getTableLayout({
      columns: [{ key: "A", header: "A", value: () => "" }, small],
      rows: [],
      gap: 16,
      padding: 32,
    });
    expect(columns.get(header)?.floor).toBe(minWidth);
  });
});

describe("fitToolbar", () => {
  const fit = (width: number) =>
    fitToolbar({
      width,
      hasSearch: true,
      labels: ["Status", "Site", "Lead", "Due"],
      hasDisplay: true,
      hasRefresh: true,
    });

  it("shortens the buttons first, and the chips after that", () => {
    expect(fit(1100)).toEqual({ narrowTools: false, compactChips: false });
    expect(fit(860)).toEqual({ narrowTools: true, compactChips: false });
    expect(fit(560)).toEqual({ narrowTools: true, compactChips: true });
    // With room for a second line, chips keep their words.
    expect(fit(640)).toEqual({ narrowTools: true, compactChips: false });
  });
});

describe("getHiddenEnds", () => {
  it("fades only the ends that hide something", () => {
    const at = (offset: number, content = 900) =>
      getHiddenEnds({ offset, width: 600, content });
    expect(at(0)).toEqual({ start: false, end: true });
    expect(at(150)).toEqual({ start: true, end: true });
    expect(at(300)).toEqual({ start: true, end: false });
    expect(at(0, 600)).toEqual({ start: false, end: false });
  });
});
