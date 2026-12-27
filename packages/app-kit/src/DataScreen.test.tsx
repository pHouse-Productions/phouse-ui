// @vitest-environment happy-dom
import { Button, Text, type FilterFacet, type RecordColumn } from "@phouse/ui";
import { Platform } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DataScreen, type DataScreenProps } from "./DataScreen";
import {
  createServer,
  focus,
  getRole,
  getTestId,
  press,
  queryTestId,
  renderApp,
  setWindowWidth,
  type,
  wait,
} from "./testing";
import {
  useServerRecordTable,
  type ServerTablePage,
  type ServerTableRequest,
} from "./useServerRecordTable";

type Job = { id: string; site: string };
const jobs: Job[] = [
  { id: "J-1", site: "Mill" },
  { id: "J-2", site: "Dock" },
];
const columns: RecordColumn<Job>[] = [
  { key: "id", header: "Id", value: (job) => job.id, mobile: "title" },
  { key: "site", header: "Site", value: (job) => job.site, mobile: "status" },
];
const facets: FilterFacet<Job>[] = [
  {
    key: "due",
    label: "Due",
    type: "dateRange",
    value: () => null,
    today: "2026-03-12",
  },
];

let server: ReturnType<
  typeof createServer<ServerTableRequest, ServerTablePage<Job>>
>;
beforeEach(() => {
  server = createServer();
});
const { OS } = Platform;
afterEach(() => {
  Platform.OS = OS;
  vi.unstubAllGlobals();
});

const Screen = (props: Partial<DataScreenProps<Job>>) => {
  const list = useServerRecordTable<Job>({
    queryKey: ["jobs"],
    queryFn: server.queryFn,
    getRowId: (job) => job.id,
    searchDebounceMs: 0,
  });
  return (
    <DataScreen
      list={list}
      header={{ title: "Jobs" }}
      columns={columns}
      columnsBesideDetail={columns.slice(0, 1)}
      facets={facets}
      getRowLabel={(job) => `Open ${job.id}`}
      getDetailTitle={(job) => job.id}
      renderDetail={(job, { close, presentation }) => (
        <>
          <Text testID="detail">{`${job.site} in ${presentation}`}</Text>
          <Button onPress={close}>Close</Button>
        </>
      )}
      {...props}
    />
  );
};
const show = async (props: Partial<DataScreenProps<Job>> = {}) => {
  const view = renderApp(<Screen {...props} />);
  await server.answer({ rows: jobs });
  return view;
};
const active = () =>
  document.querySelector('[aria-current="true"]')?.textContent ?? null;
/** On wide screens the whole row opens the record. */
const row = (id: string): HTMLElement => {
  const found = [
    ...document.querySelectorAll<HTMLElement>('[role="row"][tabindex="0"]'),
  ].find((element) => element.textContent?.includes(id));
  if (!found) throw new Error(`No row holds "${id}".`);
  return found;
};
const headers = () => document.querySelectorAll('[role="columnheader"]').length;

describe("DataScreen", () => {
  it("opens a record beside the list, and marks its row", async () => {
    await show();
    expect(headers()).toBe(2);
    focus(row("J-2"));
    press(row("J-2"));
    expect(getTestId("detail").textContent).toBe("Dock in pane");
    expect(getRole("complementary", "J-2")).toBeDefined();
    expect(active()).toContain("J-2");
    expect(headers()).toBe(1);
    press(getRole("button", "Close"));
    expect(queryTestId("detail")).toBeNull();
    expect(active()).toBeNull();
    expect(document.activeElement).toBe(row("J-2"));
  });

  it.each(["ios", "web"] as const)(
    "opens a record on %s without the browser's HTMLElement",
    async (os) => {
      await show();
      const target = row("J-2");
      // Hermes has no such global, so even naming it throws.
      Platform.OS = os;
      vi.stubGlobal("HTMLElement", undefined);
      Reflect.deleteProperty(globalThis, "HTMLElement");
      press(target);
      vi.unstubAllGlobals();
      expect(getTestId("detail").textContent).toBe("Dock in pane");
      press(getRole("button", "Close"));
      expect(queryTestId("detail")).toBeNull();
    },
  );

  it("opens a record over the list on a phone", async () => {
    setWindowWidth(390);
    await show();
    press(getRole("button", "Open J-1"));
    expect(queryTestId("bottom-sheet")).not.toBeNull();
    expect(getTestId("detail").textContent).toBe("Mill in overlay");
    press(getRole("button", "Close"));
    await wait(400);
    expect(queryTestId("detail")).toBeNull();
  });

  it("keeps a record open when a search drops its row", async () => {
    await show();
    press(row("J-1"));
    type(document.querySelector("input"), "dock");
    await wait();
    expect(server.request().search).toBe("dock");
    await server.answer({ rows: jobs.slice(1) });
    expect(getTestId("detail").textContent).toBe("Mill in pane");
    expect(active()).toBeNull();
  });

  it("lets a link open a record that is not in the list", async () => {
    const onActiveRowIdChange = vi.fn();
    const props = { activeRowId: "J-9", onActiveRowIdChange };
    const view = await show(props);
    expect(queryTestId("detail")).toBeNull();
    view.rerender(<Screen {...props} activeRow={{ id: "J-9", site: "Far" }} />);
    expect(getTestId("detail").textContent).toBe("Far in pane");
    press(getRole("button", "Close"));
    expect(onActiveRowIdChange).toHaveBeenCalledExactlyOnceWith(null);
  });

  it("sends a range of days to the server", async () => {
    await show();
    press(getTestId("filter-due"));
    await wait();
    press(getRole("button", "Last 7 days"));
    await wait();
    expect(server.request().filters).toEqual({
      due: ["2026-03-06..2026-03-12"],
    });
  });

  it("filters from the sheet on a phone, and asks the server", async () => {
    setWindowWidth(390);
    await show();
    press(getTestId("filter-tray-open"));
    press(getTestId("filter-row-due"));
    press(getRole("button", "Last 7 days"));
    await wait();
    expect(server.request().filters).toEqual({
      due: ["2026-03-06..2026-03-12"],
    });
    await server.answer({ rows: jobs.slice(1), totalCount: 1 });
    expect(getTestId("filter-tray-open").textContent).toBe("1");
    expect(getTestId("filter-tray-done").textContent).toBe("Show 1 record");
  });
});

describe("the toolbar around the table", () => {
  beforeEach(() => localStorage.clear());
  const showAll = async (props: Partial<DataScreenProps<Job>> = {}) => {
    const view = renderApp(<Screen {...props} />);
    await server.answer({ rows: jobs, totalCount: 57 });
    return view;
  };

  it("shows how many records there are beside the title", async () => {
    await showAll();
    expect(
      getRole("heading", "Jobs").parentElement?.parentElement?.textContent,
    ).toContain("57");
  });

  it("asks the server again from the refresh button", async () => {
    await showAll();
    const before = server.count();
    press(getTestId("table-refresh"));
    await wait();
    expect(server.count()).toBe(before + 1);
    await server.answer({ rows: jobs, totalCount: 57 });
  });

  it("has no refresh button when it is turned off", async () => {
    await showAll({ refreshable: false });
    expect(queryTestId("table-refresh")).toBeNull();
    expect(queryTestId("table-columns")).toBeNull();
  });

  it("keeps hidden columns and the view for the next visit", async () => {
    const display = { storageKey: "jobs" };
    const view = await showAll({ display });
    press(getTestId("table-columns"));
    await wait();
    press(getTestId("column-site"));
    expect(headers()).toBe(1);
    press(getRole("radio", "Cards"));
    expect(queryTestId("record-cards")).not.toBeNull();
    view.rerender(null);
    view.rerender(<Screen display={display} />);
    expect(getTestId("record-cards").textContent).not.toContain("Mill");
  });
});

describe("the end of the list", () => {
  const all = (id: string) =>
    document.querySelectorAll(`[data-testid="${id}"]`).length;

  it.each([1280, 390])(
    "has one count and one button at %ipx",
    async (width) => {
      setWindowWidth(width);
      renderApp(<Screen />);
      await server.answer({ rows: jobs, totalCount: 5, nextCursor: "2" });
      expect(all("record-summary")).toBe(1);
      expect(getTestId("record-summary").textContent).toBe(
        "Showing 2 of 5 records",
      );
      expect(all("record-load-more")).toBe(1);
      expect(all("load-more")).toBe(0);
      press(getTestId("record-load-more"));
      await server.fail("Timed out");
      expect(getTestId("record-load-more-error").textContent).toContain(
        "Timed out",
      );
      expect(all("record-load-more") + all("record-retry")).toBe(0);
      press(getTestId("record-load-more-retry"));
      await server.answer({
        rows: [{ id: "J-3", site: "Yard" }],
        totalCount: 3,
        nextCursor: null,
      });
      expect(getTestId("record-summary").textContent).toBe("3 records");
      expect(all("record-load-more") + all("record-load-more-error")).toBe(0);
    },
  );
});
