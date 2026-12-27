// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import {
  RecordTable,
  UIProvider,
  type RecordColumn,
  type RecordTableProps,
} from "../index";
import { getRole, getTestId, queryTestId, wait } from "../testing/queries";
import {
  press,
  render,
  reportWidth,
  setWindowWidth,
  type,
} from "../testing/render";

type Job = { id: string; code: string; hours: number };
const rows: Job[] = [
  { id: "b", code: "B", hours: 2 },
  { id: "a", code: "A", hours: 9 },
  { id: "c", code: "C", hours: 5 },
];
const columns: RecordColumn<Job>[] = [
  { key: "name", header: "Name", value: ({ id }) => id },
  { key: "code", header: "Code", minWidth: 64, value: ({ code }) => code },
  {
    key: "hours",
    header: "Hours",
    type: "number",
    minWidth: 72,
    value: ({ hours }) => hours,
  },
];
const table = (props: Partial<RecordTableProps<Job>> = {}) => (
  <UIProvider reducedMotion>
    <RecordTable
      aria-label="Jobs"
      rows={rows}
      columns={columns}
      getRowId={({ id }) => id}
      style={{ opacity: 0.9 }}
      {...props}
    />
  </UIProvider>
);
const root = () => {
  const found = [...document.querySelectorAll("div")].find(
    (element) => getComputedStyle(element).opacity === "0.9",
  );
  if (!found) throw new Error("No table");
  return found;
};
const firstCells = () =>
  [...document.querySelectorAll('[role="row"]')]
    .slice(1)
    .map((row) => row.querySelector('[role="cell"]')?.textContent);

describe("hideFooter", () => {
  it.each([1280, 390])("leaves out the count and footer at %ipx", (width) => {
    setWindowWidth(width);
    const view = render(table({ footer: "Mine" }));
    expect(queryTestId("record-footer")).not.toBeNull();
    view.rerender(table({ footer: "Mine", hideFooter: true }));
    expect(queryTestId("record-footer")).toBeNull();
    expect(queryTestId("record-summary")).toBeNull();
    view.rerender(table({ hideFooter: true, pageSize: 1 }));
    expect(queryTestId("record-load-more")).toBeNull();
  });

  it("moves Clear to the toolbar", () => {
    render(table({ hideFooter: true }));
    type(getTestId("record-search"), "a");
    press(getRole("button", "Clear"));
    expect(getTestId("record-search")).toHaveProperty("value", "");
  });

  it("rounds the last row into the frame", () => {
    const view = render(table());
    const corner = () => {
      const last = [...document.querySelectorAll('[role="row"]')].at(-1);
      return last && getComputedStyle(last).borderBottomLeftRadius;
    };
    const plain = corner();
    view.rerender(table({ hideFooter: true }));
    expect(corner()).not.toBe(plain);
  });
});

describe("allowSortReset", () => {
  it("goes up, down and back to the order of the rows", () => {
    const onSortChange = vi.fn();
    render(table({ allowSortReset: true, onSortChange }));
    const sort = () => press(getRole("button", "Sort by Name"));
    sort();
    expect(firstCells()).toEqual(["a", "b", "c"]);
    sort();
    expect(firstCells()).toEqual(["c", "b", "a"]);
    sort();
    expect(firstCells()).toEqual(["b", "a", "c"]);
    expect(onSortChange.mock.calls.at(-1)).toEqual([null]);
    sort();
    expect(firstCells()).toEqual(["a", "b", "c"]);
  });

  it("only flips by default", () => {
    const onSortChange = vi.fn();
    render(table({ onSortChange }));
    for (let count = 0; count < 3; count++)
      press(getRole("button", "Sort by Name"));
    expect(onSortChange.mock.calls.at(-1)).toEqual([
      { key: "name", direction: "asc" },
    ]);
  });

  it("has a default order for cards", async () => {
    setWindowWidth(390);
    const onSortChange = vi.fn();
    render(
      table({
        allowSortReset: true,
        initialSort: { key: "name", direction: "asc" },
        onSortChange,
      }),
    );
    press(getTestId("record-sort"));
    await wait();
    press(getTestId("sort-default"));
    expect(onSortChange).toHaveBeenCalledExactlyOnceWith(null);
  });
});

describe("responsiveBy", () => {
  it("follows the window by default", () => {
    render(table());
    expect(queryTestId("record-table")).not.toBeNull();
    expect(() => reportWidth(root(), 400)).toThrow("Nothing is measured.");
  });

  it("follows its own width with container", () => {
    render(table({ responsiveBy: "container" }));
    reportWidth(root(), 1000);
    expect(queryTestId("record-table")).not.toBeNull();
    reportWidth(root(), 420);
    expect(queryTestId("record-table")).toBeNull();
    expect(
      document.querySelectorAll('[data-testid="record-card"]'),
    ).toHaveLength(3);
    reportWidth(root(), 1000);
    expect(queryTestId("record-table")).not.toBeNull();
  });
});

describe("recordNoun", () => {
  const entry = { singular: "entry", plural: "entries" };
  it.each([
    [{ recordNoun: "job" }, "3 jobs"],
    [{ recordNoun: entry }, "3 entries"],
    [{ recordNoun: entry, rows: rows.slice(0, 1) }, "1 entry"],
    [{ recordNoun: entry, pageSize: 2 }, "Showing 2 of 3 entries"],
    [
      { recordNoun: entry, mode: "server" as const, hasMore: true },
      "3 entries loaded",
    ],
    [{}, "3 records"],
  ])("counts %o", (props, expected) => {
    render(table(props));
    expect(getTestId("record-summary").textContent).toBe(expected);
  });

  it("names them when nothing matches or loads", () => {
    const view = render(table({ recordNoun: "job" }));
    type(getTestId("record-search"), "zzz");
    expect(document.body.textContent).toContain("No matching jobs");
    view.rerender(table({ recordNoun: "job", loading: true, rows: [] }));
    expect(getTestId("record-loading").textContent).toBe("Loading jobs");
  });
});

it("keeps a small minWidth of a column", () => {
  render(table({ sort: null }));
  const headers = [...document.querySelectorAll('[role="columnheader"]')];
  expect(headers.map((cell) => getComputedStyle(cell).minWidth)).toEqual([
    "200px",
    "64px",
    "72px",
  ]);
});

describe("tones of bulk actions", () => {
  it("fills the accent one and puts the danger one last", () => {
    const onPress = vi.fn();
    render(
      table({
        selectable: true,
        selectedIds: ["a"],
        bulkActions: [
          { id: "drop", label: "Drop", tone: "danger", onPress },
          { id: "plain", label: "Plain", onPress },
          { id: "assign", label: "Assign", tone: "accent", onPress },
          { id: "old", label: "Old", destructive: true, onPress },
        ],
      }),
    );
    const buttons = [
      ...getTestId("bulk-bar").querySelectorAll('[data-testid^="bulk-"]'),
    ].filter(({ tagName }) => tagName === "BUTTON");
    expect(buttons.map(({ textContent }) => textContent)).toEqual([
      "",
      "Plain",
      "Assign",
      "Drop",
      "Old",
    ]);
    const fill = (id: string) =>
      getComputedStyle(getTestId(`bulk-${id}`)).backgroundColor;
    expect(fill("assign")).not.toBe(fill("plain"));
    expect(fill("assign")).not.toBe(fill("drop"));
    expect(fill("old")).toBe(fill("drop"));
    press(getTestId("bulk-assign"));
    expect(onPress).toHaveBeenCalledWith(["a"]);
  });
});
