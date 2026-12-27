// @vitest-environment happy-dom
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  RecordTable,
  UIProvider,
  createTheme,
  useInsidePressable,
  type RecordColumn,
  type RecordTableProps,
} from "../index";
import { getRole, getTestId, queryRole, queryTestId } from "../testing/queries";
import { press, render, setWindowWidth, type } from "../testing/render";

type Job = { id: string; site: string };
const rows: Job[] = [
  { id: "J-3", site: "Mill" },
  { id: "J-1", site: "Harbor" },
  { id: "J-2", site: "Depot" },
];
const columns: RecordColumn<Job>[] = [
  { key: "id", header: "Id", value: (job) => job.id, mobile: "title" },
  { key: "site", header: "Site", value: (job) => job.site, mobile: "status" },
];
const table = (props: Partial<RecordTableProps<Job>> = {}) => (
  <UIProvider>
    <RecordTable
      aria-label="Jobs"
      rows={rows}
      columns={columns}
      getRowId={(job) => job.id}
      getRowLabel={(job) => `Open ${job.id}`}
      {...props}
    />
  </UIProvider>
);
const text = () => document.body.textContent ?? "";
const rowTexts = () =>
  [...document.querySelectorAll('[role="row"]')]
    .slice(1)
    .map((row) => row.textContent);

describe("server mode", () => {
  it("shows the rows in the server's order and only reports requests", () => {
    const onSortChange = vi.fn();
    const onSearchChange = vi.fn();
    render(
      table({
        mode: "server",
        sort: { key: "id", direction: "asc" },
        onSortChange,
        search: "zzz",
        onSearchChange,
        totalCount: 40,
      }),
    );
    expect(rowTexts()).toEqual(["J-3Mill", "J-1Harbor", "J-2Depot"]);
    press(getRole("button", "Sort by Id"));
    expect(onSortChange).toHaveBeenCalledExactlyOnceWith({
      key: "id",
      direction: "desc",
    });
    type(getTestId("record-search"), "mill");
    expect(onSearchChange).toHaveBeenCalledWith("mill");
    expect(getTestId("record-summary").textContent).toBe(
      "Showing 3 of 40 records",
    );
  });

  it("asks for the next page once until it settles", () => {
    const onLoadMore = vi.fn();
    const server = { mode: "server", hasMore: true, onLoadMore } as const;
    const view = render(table(server));
    // Two clicks in one event, before anything can render.
    const button = getTestId("record-load-more");
    press(button);
    press(button);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    view.rerender(table({ ...server, loadingMore: true }));
    press(getTestId("record-load-more"));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    view.rerender(table(server));
    press(getTestId("record-load-more"));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    view.rerender(table({ ...server, hasMore: false }));
    expect(queryTestId("record-load-more")).toBeNull();
  });

  it("keeps loaded rows under an error, and offers a retry", () => {
    const onRetry = vi.fn();
    render(table({ mode: "server", error: new Error("Offline"), onRetry }));
    expect(rowTexts()).toHaveLength(3);
    expect(text()).toContain("The list could not be updated");
    expect(text()).toContain("Offline. You still see");
    press(getTestId("record-retry"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("fills an empty table with the state it is in", () => {
    const server = { mode: "server", rows: [] } as const;
    const view = render(table({ ...server, loading: true }));
    expect(queryTestId("record-loading")).not.toBeNull();
    // The search stays, or nobody could undo a search with no results.
    expect(queryTestId("record-search")).not.toBeNull();
    view.rerender(table({ ...server, error: "Offline" }));
    expect(text()).toContain("The records did not load");
    view.rerender(table(server));
    expect(text()).toContain("Nothing here yet");
    const onResetFilters = vi.fn();
    view.rerender(table({ ...server, isFiltered: true, onResetFilters }));
    expect(text()).toContain("No matching records");
    press(getRole("button", "Clear search and filters"));
    expect(onResetFilters).toHaveBeenCalledTimes(1);
  });
});

describe("row selection", () => {
  const selectAll = () => getTestId("select-all").getAttribute("aria-checked");
  const boxes = () => [
    ...document.querySelectorAll<HTMLElement>('[data-testid="select-row"]'),
  ];

  it("ticks rows without opening them, and all visible ones at once", () => {
    const onRowPress = vi.fn();
    const onSelectedIdsChange = vi.fn();
    const onPress = vi.fn();
    render(
      table({
        selectable: true,
        onRowPress,
        onSelectedIdsChange,
        bulkActions: [
          { id: "delete", label: "Delete", destructive: true, onPress },
          { id: "assign", label: "Assign", onPress },
        ],
      }),
    );
    expect(selectAll()).toBe("false");
    expect(queryTestId("bulk-bar")).toBeNull();
    press(boxes()[0]);
    expect(onRowPress).not.toHaveBeenCalled();
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["J-3"]);
    expect(selectAll()).toBe("mixed");
    press(getTestId("select-all"));
    expect(selectAll()).toBe("true");
    expect(getTestId("bulk-count").textContent).toBe("3 selected");
    // Destructive last.
    expect(getTestId("bulk-bar").textContent).toMatch(/AssignDelete$/);
    press(getTestId("bulk-delete"));
    expect(onPress).toHaveBeenCalledExactlyOnceWith(["J-3", "J-1", "J-2"]);
    press(getTestId("bulk-clear"));
    expect(selectAll()).toBe("false");
    press(document.querySelector('[data-testid="record-open"]'));
    expect(onRowPress).toHaveBeenCalledExactlyOnceWith(rows[0]);
  });

  it("says when ticked rows are hidden, and drops deleted ones", () => {
    const view = render(table({ selectable: true }));
    press(getTestId("select-all"));
    type(getTestId("record-search"), "harbor");
    expect(getTestId("bulk-count").textContent).toBe("3 selected, 2 not shown");
    view.rerender(table({ selectable: true, rows: rows.slice(0, 2) }));
    expect(getTestId("bulk-count").textContent).toBe("2 selected, 1 not shown");
  });
});

describe("the open row", () => {
  it.each([
    ["row", 1280],
    ["card", 390],
  ])("is marked as a %s", (kind, width) => {
    setWindowWidth(width);
    const theme = createTheme("executiveLight", {
      components: {
        RecordTable: {
          rowActive: { zIndex: 71 },
          cardActive: { zIndex: 71 },
          rowAlternate: { zIndex: 72 },
          cardAlternate: { zIndex: 72 },
        },
      },
    });
    render(
      <UIProvider preset={theme}>{table({ activeRowId: "J-1" })}</UIProvider>,
    );
    const current = document.querySelectorAll('[aria-current="true"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent, kind).toContain("J-1");
  });
});

describe("buttons in rows", () => {
  const Probe = () => (
    <span data-testid="probe">{String(useInsidePressable())}</span>
  );
  const withProbe: RecordColumn<Job>[] = [
    ...columns.slice(0, 1),
    {
      key: "site",
      header: "Site",
      value: (job) => job.site,
      render: () => <Probe />,
      mobile: "status",
    },
  ];
  const show = (props: Partial<RecordTableProps<Job>>): ReactNode =>
    table({ columns: withProbe, rows: rows.slice(0, 1), ...props });

  it.each([1280, 390])("never sit inside another button at %i", (width) => {
    setWindowWidth(width);
    const onRowPress = vi.fn();
    const onArchive = vi.fn();
    render(
      show({
        onRowPress,
        selectable: true,
        rowActions: () => <Button onPress={onArchive}>Archive</Button>,
      }),
    );
    expect(document.querySelector("button button")).toBeNull();
    expect(document.querySelector('button [role="checkbox"]')).toBeNull();
    press(getRole("button", "Archive"));
    expect(onArchive).toHaveBeenCalledTimes(1);
    expect(onRowPress).not.toHaveBeenCalled();
  });

  it("tells cells whether their row opens", () => {
    const view = render(show({ onRowPress: () => {} }));
    expect(getTestId("probe").textContent).toBe("true");
    view.rerender(show({}));
    expect(getTestId("probe").textContent).toBe("false");
    expect(queryRole("checkbox", "Select all rows")).toBeUndefined();
  });
});
