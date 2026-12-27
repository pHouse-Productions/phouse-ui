// @vitest-environment happy-dom
import {
  FilterBar,
  useFilterBar,
  type FacetSelection,
  type SelectOption,
} from "@phouse/ui";
import { Platform } from "react-native";
import { describe, expect, it, vi } from "vitest";
import { DataScreen } from "./DataScreen";
import {
  createServer,
  getRole,
  getTestId,
  hermesMissing,
  press,
  queryTestId,
  removeGlobals,
  renderApp,
  setWindowWidth,
  type,
  wait,
} from "./testing";
import {
  useAsyncFilterFacet,
  type UseAsyncFilterFacetOptions,
} from "./useAsyncFilterFacet";
import type { AsyncOptionRequest } from "./useOptionSearch";
import {
  useServerRecordTable,
  type ServerTablePage,
  type ServerTableRequest,
} from "./useServerRecordTable";

type Job = { id: string };
const option = (value: string): SelectOption => ({
  value,
  label: value.toUpperCase(),
});

const mount = (
  options: Partial<UseAsyncFilterFacetOptions<Job>> = {},
  initial: FacetSelection = {},
) => {
  const server = createServer<AsyncOptionRequest, readonly SelectOption[]>();
  const Host = ({ tenant = "a" }: { tenant?: string }) => {
    const { facet } = useAsyncFilterFacet<Job>({
      key: "site",
      label: "Site",
      queryKey: ["sites", tenant],
      queryFn: server.queryFn,
      searchDebounceMs: 0,
      multiple: true,
      selected: initial["site"],
      ...options,
    });
    const filters = useFilterBar<Job>({
      facets: [facet],
      defaultSelection: initial,
    });
    return <FilterBar filters={filters} />;
  };
  const view = renderApp(<Host />);
  return {
    server,
    switchTenant: () => view.rerender(<Host tenant="b" />),
  };
};
const chip = () => getTestId("filter-site").textContent;
const open = async () => {
  press(getTestId("filter-site"));
  await wait();
};
const search = () => getTestId("filter-popover").querySelector("input");
const options = () =>
  [...document.querySelectorAll('[role="option"]')].map((item) =>
    item.getAttribute("aria-label"),
  );

describe("useAsyncFilterFacet", () => {
  it("asks only once the list opens, and waits for a pause in typing", async () => {
    const { server } = mount({ searchDebounceMs: 20 });
    await wait();
    expect(server.count()).toBe(0);
    await open();
    expect(server.request().search).toBe("");
    await server.answer([option("ash")]);
    type(search(), "b");
    type(search(), " ba ");
    expect(server.count()).toBe(1);
    await wait(40);
    expect(server.count()).toBe(2);
    expect(server.request().search).toBe("ba");
  });

  it("cancels an old request and drops its answer", async () => {
    const { server } = mount();
    await open();
    await server.answer([option("ash")]);
    type(search(), "b");
    await wait();
    type(search(), "ba");
    await wait();
    expect(server.request(-2).signal.aborted).toBe(true);
    await server.answer([option("bay")]);
    await server.answer([option("wrong")], -2);
    expect(options()).toEqual(["BAY"]);
  });

  it("keeps picks, with their names, across searches", async () => {
    const { server } = mount();
    await open();
    await server.answer([option("ash")]);
    press(getRole("option", "ASH"));
    type(search(), "b");
    await wait();
    await server.answer([option("bay")]);
    expect(options()).toEqual(["ASH", "BAY"]);
    press(getRole("option", "BAY"));
    expect(chip()).toBe("Site: ASH+1");
    press(getTestId("filter-site-clear"));
    expect(chip()).toBe("Site");
  });

  it("shows a failed search and tries it again", async () => {
    const { server } = mount();
    await open();
    await server.fail("No answer");
    expect(getTestId("combobox-status").textContent).toContain("No answer");
    press(getRole("button", "Try again"));
    await wait();
    await server.answer([option("ash")]);
    expect(options()).toEqual(["ASH"]);
  });

  it("fetches the names of values from a link", async () => {
    const loadSelected = vi.fn(async (request: { values: readonly string[] }) =>
      request.values.map(option),
    );
    const { server } = mount({ loadSelected }, { site: ["elm", "fir"] });
    await wait();
    expect(loadSelected).toHaveBeenCalledOnce();
    expect(loadSelected.mock.calls[0]?.[0].values).toEqual(["elm", "fir"]);
    expect(chip()).toBe("Site: ELM+1");
    expect(server.count()).toBe(0);
  });

  it("starts over for another list", async () => {
    const { server, switchTenant } = mount();
    await open();
    await server.answer([option("ash")]);
    switchTenant();
    await wait();
    expect(options()).toEqual([]);
    await server.answer([option("oak")]);
    expect(options()).toEqual(["OAK"]);
  });

  it.each(["ios", "web"] as const)(
    "opens in the tray on %s without the browser's globals",
    async (os) => {
      setWindowWidth(390);
      const { server } = mount();
      Platform.OS = os;
      removeGlobals(...hermesMissing.filter((name) => name !== "DOMException"));
      press(getTestId("filter-tray-open"));
      press(getTestId("filter-row-site"));
      vi.unstubAllGlobals();
      await wait();
      expect(server.count()).toBe(1);
      await server.answer([option("ash")]);
      press(getRole("option", "ASH"));
      press(getTestId("filter-tray-back"));
      expect(getTestId("filter-row-site").getAttribute("aria-label")).toBe(
        "Site: ASH",
      );
    },
  );

  it("filters a DataScreen on the server", async () => {
    const list = createServer<ServerTableRequest, ServerTablePage<Job>>();
    const sites = createServer<AsyncOptionRequest, readonly SelectOption[]>();
    const Screen = () => {
      const jobs = useServerRecordTable<Job>({
        queryKey: ["jobs"],
        queryFn: list.queryFn,
        getRowId: ({ id }) => id,
      });
      const { facet } = useAsyncFilterFacet<Job>({
        key: "site",
        label: "Site",
        queryKey: ["sites"],
        queryFn: sites.queryFn,
        multiple: true,
      });
      return (
        <DataScreen
          list={jobs}
          header={{ title: "Jobs" }}
          columns={[{ key: "id", header: "Id", value: ({ id }) => id }]}
          facets={[facet]}
        />
      );
    };
    renderApp(<Screen />);
    await list.answer({ rows: [{ id: "J-1" }] });
    await open();
    await sites.answer([option("ash")]);
    press(getRole("option", "ASH"));
    await wait();
    expect(list.request().filters).toEqual({ site: ["ash"] });
    await list.answer({ rows: [] });
    expect(chip()).toBe("Site: ASH");
    expect(queryTestId("filter-popover")).not.toBeNull();
  });
});
