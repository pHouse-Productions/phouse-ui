// @vitest-environment happy-dom
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  RecordTable,
  Text,
  UIProvider,
  type RecordColumn,
  type RecordTableProps,
} from "../index";
import { getRole, getTestId, queryTestId } from "../testing/queries";
import { press, render, setWindowWidth, type } from "../testing/render";

type Job = { id: string };
const makeRows = (count: number): Job[] =>
  Array.from({ length: count }, (_, index) => ({ id: `J-${index + 1}` }));
const columns: RecordColumn<Job>[] = [
  { key: "id", header: "Id", value: (job) => job.id },
];
const table = (props: Partial<RecordTableProps<Job>>) => (
  <StrictMode>
    <UIProvider>
      <RecordTable
        aria-label="Jobs"
        rows={makeRows(60)}
        columns={columns}
        getRowId={(job) => job.id}
        {...props}
      />
    </UIProvider>
  </StrictMode>
);
const server = {
  mode: "server",
  hasMore: true,
  onLoadMore: () => undefined,
} as const;
const counts = () =>
  [...document.querySelectorAll('[data-testid="record-summary"]')].map(
    (element) => element.textContent,
  );

describe.each([
  { view: "table", width: 1280 },
  { view: "phone cards", width: 390 },
])("the last bar of a $view", ({ width }) => {
  const show = (props: Partial<RecordTableProps<Job>>) => {
    setWindowWidth(width);
    return render(table(props));
  };

  it.each([
    [{ ...server, totalCount: 142 }, "Showing 60 of 142 records"],
    [{ ...server, totalCount: 1420 }, "Showing 60 of 1,420 records"],
    [{ ...server }, "60 records loaded"],
    [{ ...server, hasMore: false }, "60 records"],
    [{ ...server, hasMore: false, totalCount: 60 }, "60 records"],
    // A total that is behind must not claim that everything is here.
    [{ ...server, totalCount: 60 }, "60 records loaded"],
  ])("counts once: %o", (props, expected) => {
    show(props);
    expect(counts()).toEqual([expected]);
    expect(queryTestId("record-load-more") !== null).toBe(props.hasMore);
  });

  it("has the count and the button in one bar", () => {
    show({ ...server, totalCount: 142 });
    const button = getTestId("record-load-more");
    expect(button.textContent).toBe("Load more");
    const bar = getTestId("record-summary").parentElement;
    expect(bar?.contains(button)).toBe(true);
    expect(queryTestId("load-more")).toBeNull();
  });

  it("keeps the button in place while a page loads", () => {
    const onLoadMore = vi.fn();
    show({ ...server, onLoadMore, loadingMore: true });
    const button = getTestId("record-load-more");
    expect(button.getAttribute("aria-busy")).toBe("true");
    press(button);
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it("shows why a page failed, with one Retry", () => {
    const onRetryLoadMore = vi.fn();
    show({ ...server, loadMoreError: new Error("Timed out"), onRetryLoadMore });
    expect(getTestId("record-load-more-error").textContent).toBe(
      "Timed out.Retry",
    );
    expect(queryTestId("record-load-more")).toBeNull();
    expect(queryTestId("record-retry")).toBeNull();
    press(getTestId("record-load-more-retry"));
    expect(onRetryLoadMore).toHaveBeenCalledTimes(1);
  });

  it("asks for the page again when there is no onRetryLoadMore", () => {
    const onLoadMore = vi.fn();
    show({ ...server, onLoadMore, loadMoreError: "Timed out" });
    press(getTestId("record-load-more-retry"));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("takes other words for the count", () => {
    show({ ...server, footerLabel: "60 workouts · 30 of 95 days" });
    expect(counts()).toEqual(["60 workouts · 30 of 95 days"]);
    expect(queryTestId("record-load-more")).not.toBeNull();
  });

  it("gives way to a custom footer", () => {
    show({
      ...server,
      footerLabel: "Not shown",
      footer: <Text>My own end</Text>,
    });
    expect(getTestId("record-footer").textContent).toBe("My own end");
    expect(counts()).toEqual([]);
    expect(queryTestId("record-load-more")).toBeNull();
  });

  it("keeps the default for an empty footer", () => {
    show({ ...server, footer: false });
    expect(queryTestId("record-footer")).toBeNull();
    expect(counts()).toHaveLength(1);
  });

  it("pages rows in memory in the same way", () => {
    show({ pageSize: 25 });
    expect(counts()).toEqual(["Showing 25 of 60 records"]);
    press(getTestId("record-load-more"));
    expect(counts()).toEqual(["Showing 50 of 60 records"]);
    press(getTestId("record-load-more"));
    expect(counts()).toEqual(["60 records"]);
    expect(queryTestId("record-load-more")).toBeNull();
  });
});

it("says how many of the matching rows show", () => {
  render(table({ pageSize: 5 }));
  // J-1, and J-10 to J-19.
  type(getTestId("record-search"), "J-1");
  expect(counts()).toEqual(["Showing 5 of 11 matching records"]);
});

it("still clears the filters beside a custom footer", () => {
  render(table({ footer: "The end" }));
  type(getTestId("record-search"), "J-1");
  press(getRole("button", "Clear"));
  expect(getTestId("record-search")).toHaveProperty("value", "");
});

it("shows a custom footer under an empty table", () => {
  render(table({ rows: [], footer: "Add a line" }));
  expect(getTestId("record-footer").textContent).toBe("Add a line");
});

it("leaves no empty line above phone cards", () => {
  setWindowWidth(390);
  const footer = <Text>Unpaid</Text>;
  const plain = columns.map((column) => ({ ...column, sortable: false }));
  const linesAbove = () =>
    getTestId("record-cards").parentElement?.firstElementChild !==
    getTestId("record-cards");
  const { rerender } = render(table({ columns: plain, footer }));
  expect(linesAbove()).toBe(false);
  rerender(table({ columns: plain, footer, refreshing: true }));
  expect(linesAbove()).toBe(true);
  rerender(table({ columns: plain }));
  expect(linesAbove()).toBe(true);
});
