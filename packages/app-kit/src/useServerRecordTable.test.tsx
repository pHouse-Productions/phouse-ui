// @vitest-environment happy-dom
import { RecordTable, type RecordColumn } from "@phouse/ui";
import { describe, expect, it } from "vitest";
import {
  createServer,
  getRole,
  getTestId,
  press,
  queryTestId,
  renderApp,
  type,
  wait,
} from "./testing";
import {
  useServerRecordTable,
  type ServerRecordTable,
  type ServerTablePage,
  type ServerTableRequest,
  type UseServerRecordTableOptions,
} from "./useServerRecordTable";

type Job = { id: string };
const columns: RecordColumn<Job>[] = [
  { key: "id", header: "Id", value: (job) => job.id, mobile: "title" },
];
const page = (
  ids: string,
  more: Partial<ServerTablePage<Job>> = {},
): ServerTablePage<Job> => ({
  rows: ids.split("").map((id) => ({ id })),
  ...more,
});

const mount = (options: Partial<UseServerRecordTableOptions<Job>> = {}) => {
  const server = createServer<ServerTableRequest, ServerTablePage<Job>>();
  const seen: { list?: ServerRecordTable<Job> } = {};
  const Host = (props: Partial<UseServerRecordTableOptions<Job>>) => {
    const list = useServerRecordTable<Job>({
      queryKey: ["jobs"],
      queryFn: server.queryFn,
      getRowId: (job) => job.id,
      searchDebounceMs: 0,
      ...options,
      ...props,
    });
    seen.list = list;
    return (
      <RecordTable aria-label="Jobs" columns={columns} {...list.tableProps} />
    );
  };
  const view = renderApp(<Host />);
  return {
    server,
    list: () => {
      if (!seen.list) throw new Error("Not mounted.");
      return seen.list;
    },
    update: (props: Partial<UseServerRecordTableOptions<Job>>) =>
      view.rerender(<Host {...props} />),
  };
};
const shown = () =>
  [...document.querySelectorAll('[role="row"]')]
    .slice(1)
    .map((row) => row.textContent)
    .join("");
const text = () => document.body.textContent ?? "";
const search = () => getTestId("record-search");

describe("paging", () => {
  it("follows cursors to the end", async () => {
    const { server } = mount({ pageSize: 2 });
    expect(queryTestId("record-loading")).not.toBeNull();
    expect(server.request()).toMatchObject({
      search: "",
      sort: null,
      filters: {},
      cursor: null,
      page: 1,
      pageSize: 2,
    });
    await server.answer(page("ab", { nextCursor: "after-b", totalCount: 3 }));
    expect(getTestId("record-summary").textContent).toBe(
      "Showing 2 of 3 records",
    );
    press(getTestId("record-load-more"));
    expect(server.request()).toMatchObject({ cursor: "after-b", page: 2 });
    // "b" moved down a page in the meantime.
    await server.answer(page("bc", { nextCursor: null, totalCount: 3 }));
    expect(shown()).toBe("abc");
    expect(queryTestId("record-load-more")).toBeNull();
  });

  it.each([
    ["a flag", page("ab", { hasMore: true }), page("c", { hasMore: false })],
    ["a total", page("ab", { totalCount: 3 }), page("c", { totalCount: 3 })],
  ])("pages by number with %s", async (_name, first, second) => {
    const { server } = mount();
    await server.answer(first);
    press(getTestId("record-load-more"));
    expect(server.request().page).toBe(2);
    await server.answer(second);
    expect(shown()).toBe("abc");
    expect(queryTestId("record-load-more")).toBeNull();
  });

  it("never asks for the same page twice", async () => {
    const { server, list } = mount();
    await server.answer(page("a", { nextCursor: "2" }));
    const { onLoadMore } = list().tableProps;
    press(getTestId("record-load-more"));
    onLoadMore();
    onLoadMore();
    await wait();
    expect(server.count()).toBe(2);
    expect(list().tableProps.loadingMore).toBe(true);
  });

  it("tries only the failed page again", async () => {
    const { server } = mount();
    await server.answer(page("a", { nextCursor: "2" }));
    press(getTestId("record-load-more"));
    await server.fail("Timed out");
    expect(shown()).toBe("a");
    expect(getTestId("record-load-more-error").textContent).toContain(
      "Timed out",
    );
    // One message and one button. The rows themselves are fine.
    expect(queryTestId("record-retry")).toBeNull();
    expect(queryTestId("record-load-more")).toBeNull();
    press(getTestId("record-load-more-retry"));
    expect(server.request().page).toBe(2);
    await server.answer(page("b", { nextCursor: null }));
    expect(shown()).toBe("ab");
    expect(text()).not.toContain("Timed out");
    expect(server.count()).toBe(3);
  });
});

describe("search, sort and filters", () => {
  it("shows typing at once and waits before it asks", async () => {
    const { server, list } = mount({ searchDebounceMs: 20 });
    await server.answer(page("abc"));
    type(search(), "m");
    type(search(), "mi");
    expect(search()).toHaveProperty("value", "mi");
    expect(list().tableProps.refreshing).toBe(true);
    expect(server.count()).toBe(1);
    await wait(40);
    expect(server.count()).toBe(2);
    expect(server.request().search).toBe("mi");
    // An answer must not replace what someone types meanwhile.
    type(search(), "mil");
    await server.answer(page("a"));
    expect(search()).toHaveProperty("value", "mil");
  });

  it("does not ask again for a space at the end", async () => {
    const { server } = mount({ initialSearch: "mi" });
    await server.answer(page("a"));
    type(search(), "mi ");
    await wait();
    expect(server.count()).toBe(1);
    expect(search()).toHaveProperty("value", "mi ");
  });

  it("keeps the rows and the button while a new order loads", async () => {
    const { server } = mount({ initialSort: { key: "id", direction: "asc" } });
    await server.answer(page("ab", { nextCursor: "2" }));
    press(getRole("button", "Sort by Id"));
    expect(server.request().sort).toEqual({ key: "id", direction: "desc" });
    expect(shown()).toBe("ab");
    expect(queryTestId("record-refreshing")).not.toBeNull();
    expect(getTestId("record-load-more").getAttribute("aria-disabled")).toBe(
      "true",
    );
    await server.answer(page("zy"));
    expect(shown()).toBe("zy");
  });

  it("cancels an old search, whose answer never shows", async () => {
    const { server } = mount();
    await server.answer(page("a"));
    type(search(), "x");
    type(search(), "xy");
    await wait();
    expect(server.request(-2).signal.aborted).toBe(true);
    await server.answer(page("n"));
    await server.answer(page("o"), -2);
    expect(shown()).toBe("n");
  });

  it("clears everything but the sort", async () => {
    const { server, list } = mount({
      initialSearch: "q",
      initialFilters: { status: ["open"] },
      initialSort: { key: "id", direction: "asc" },
    });
    await server.answer(page(""));
    expect(text()).toContain("No matching records");
    press(getRole("button", "Clear search and filters"));
    expect(server.request()).toMatchObject({
      search: "",
      filters: {},
      sort: { key: "id" },
    });
    expect(list().isFiltered).toBe(false);
  });
});

describe("failures", () => {
  it("says so when nothing ever loaded", async () => {
    const { server } = mount();
    await server.fail("Offline");
    expect(text()).toContain("The records did not load");
    press(getTestId("record-retry"));
    await wait();
    expect(queryTestId("record-loading")).not.toBeNull();
    await server.answer(page("a"));
    expect(shown()).toBe("a");
  });

  it("keeps the rows when a refresh or a new search fails", async () => {
    const { server, list } = mount();
    await server.answer(page("ab", { nextCursor: "2" }));
    void list().refetch();
    await wait();
    await server.fail("Offline");
    expect(shown()).toBe("ab");
    expect(text()).toContain("The list could not be updated");
    type(search(), "x");
    await wait();
    await server.fail("Still offline");
    expect(shown()).toBe("ab");
    expect(text()).toContain("Still offline");
    // The next page belongs to the old search.
    expect(queryTestId("record-load-more")).toBeNull();
    press(getTestId("record-retry"));
    await wait();
    await server.answer(page("x"));
    expect(shown()).toBe("x");
  });

  it("never shows the rows of another list", async () => {
    const { server, update } = mount({ queryKey: ["jobs", "tenant-1"] });
    await server.answer(page("a"));
    update({ queryKey: ["jobs", "tenant-2"] });
    expect(shown()).toBe("");
    expect(queryTestId("record-loading")).not.toBeNull();
    await server.fail("Not allowed");
    expect(shown()).toBe("");
    expect(text()).toContain("Not allowed");
  });
});
