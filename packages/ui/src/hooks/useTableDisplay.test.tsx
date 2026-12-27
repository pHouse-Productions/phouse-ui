// @vitest-environment happy-dom
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RecordColumn } from "../components/recordColumn";
import { removeGlobals } from "../testing/globals";
import { wait } from "../testing/queries";
import { renderHook } from "../testing/render";
import {
  defaultDisplayStorage,
  parseDisplayChoices,
  useTableDisplay,
  type TableDisplayStorage,
  type UseTableDisplayOptions,
} from "./useTableDisplay";

type Job = { id: string };
const column = (
  key: string,
  more: Partial<RecordColumn<Job>> = {},
): RecordColumn<Job> => ({ key, header: key, value: (job) => job.id, ...more });
const columns = [
  column("name", { mobile: "title" }),
  column("site"),
  column("crew", { defaultHidden: true }),
  column("status", { hideable: false }),
];
const mount = (more: Partial<UseTableDisplayOptions<Job>> = {}) =>
  renderHook(
    (options: UseTableDisplayOptions<Job>) => useTableDisplay(options),
    {
      columns,
      ...more,
    },
  );

describe("useTableDisplay", () => {
  beforeEach(() => localStorage.clear());

  it("starts with the defaults, hides columns and goes back", () => {
    const hook = mount();
    expect(hook.current.hiddenColumns).toEqual(["crew"]);
    expect(hook.current.isCustomized).toBe(false);
    act(() => hook.current.toggleColumn("site"));
    act(() => hook.current.toggleColumn("crew"));
    expect(hook.current.hiddenColumns).toEqual(["site"]);
    expect(hook.current.isCustomized).toBe(true);
    act(() => hook.current.setView("cards"));
    expect(hook.current.view).toBe("cards");
    act(() => hook.current.reset());
    expect(hook.current).toMatchObject({
      hiddenColumns: ["crew"],
      view: null,
      isCustomized: false,
    });
  });

  it("never hides the title or a locked column", () => {
    const hook = mount();
    act(() => hook.current.toggleColumn("name"));
    act(() => hook.current.toggleColumn("status"));
    expect(hook.current.hiddenColumns).toEqual(["crew"]);
    expect(
      hook.current.columnOptions
        .filter(({ locked }) => locked)
        .map(({ key }) => key),
    ).toEqual(["name", "status"]);
  });

  it("remembers columns and the view for each key", () => {
    const first = mount({ storageKey: "jobs" });
    act(() => first.current.toggleColumn("site"));
    act(() => first.current.setView("cards"));
    expect(mount({ storageKey: "jobs" }).current).toMatchObject({
      hiddenColumns: ["site", "crew"],
      view: "cards",
    });
    expect(mount({ storageKey: "visits" }).current).toMatchObject({
      hiddenColumns: ["crew"],
      view: null,
    });
  });

  it("works with a storage that answers later, and keeps newer choices", async () => {
    const saved = JSON.stringify({ hidden: ["site"], view: "table" });
    const storage: TableDisplayStorage = {
      getItem: async () => saved,
      setItem: vi.fn(async () => undefined),
    };
    const slow = mount({ storageKey: "jobs", storage });
    await wait();
    expect(slow.current).toMatchObject({
      hiddenColumns: ["site"],
      view: "table",
    });
    const quick = mount({ storageKey: "jobs", storage });
    act(() => quick.current.setView("cards"));
    await wait();
    expect(quick.current.view).toBe("cards");
    expect(storage.setItem).toHaveBeenCalledWith(
      "phouse-ui.table.jobs",
      JSON.stringify({ hidden: ["crew"], view: "cards" }),
    );
  });

  it("keeps the defaults when the storage fails", async () => {
    const storage: TableDisplayStorage = {
      getItem: () => Promise.reject(new Error("Full")),
      setItem: () => Promise.reject(new Error("Full")),
    };
    const hook = mount({ storageKey: "jobs", storage });
    act(() => hook.current.setView("cards"));
    await wait();
    expect(hook.current.view).toBe("cards");
  });

  it("keeps the defaults when the storage throws at once", async () => {
    const refuse = () => {
      throw new Error("Refused");
    };
    const storage = { getItem: vi.fn(refuse), setItem: vi.fn(refuse) };
    const hook = mount({ storageKey: "jobs", storage });
    expect(hook.current).toMatchObject({ hiddenColumns: ["crew"], view: null });
    act(() => hook.current.setView("cards"));
    await wait();
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(hook.current.view).toBe("cards");
    hook.rerender({ columns, storageKey: "visits", storage });
    await wait();
    expect(hook.current.view).toBeNull();
  });

  it("asks each storage once", async () => {
    const saved = JSON.stringify({ hidden: [], view: "cards" });
    const slow = { getItem: vi.fn(async () => saved), setItem: vi.fn() };
    const quick = { getItem: vi.fn(() => saved), setItem: vi.fn() };
    const hook = mount({ storageKey: "jobs", storage: slow });
    await wait();
    expect(hook.current.view).toBe("cards");
    expect(slow.getItem).toHaveBeenCalledTimes(1);
    hook.rerender({ columns, storageKey: "visits", storage: slow });
    await wait();
    expect(hook.current.view).toBe("cards");
    expect(slow.getItem).toHaveBeenCalledTimes(2);
    mount({ storageKey: "jobs", storage: quick });
    await wait();
    expect(quick.getItem).toHaveBeenCalledTimes(1);
  });

  it("asks a storage that replaces another one", async () => {
    const empty = { getItem: () => null, setItem: vi.fn() };
    const full = {
      getItem: async () => JSON.stringify({ hidden: [], view: "cards" }),
      setItem: vi.fn(),
    };
    const hook = mount({ storageKey: "jobs", storage: empty });
    hook.rerender({ columns, storageKey: "jobs", storage: full });
    await wait();
    expect(hook.current.view).toBe("cards");
  });

  it("goes back to the defaults after localStorage is cleared", () => {
    const first = mount({ storageKey: "jobs" });
    act(() => first.current.setView("cards"));
    act(() => first.current.toggleColumn("site"));
    expect(mount({ storageKey: "jobs" }).current.view).toBe("cards");
    localStorage.clear();
    expect(defaultDisplayStorage.getItem("phouse-ui.table.jobs")).toBeNull();
    expect(mount({ storageKey: "jobs" }).current).toMatchObject({
      hiddenColumns: ["crew"],
      view: null,
    });
  });

  it("remembers in memory when localStorage refuses", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("Refused");
      },
      setItem: () => {
        throw new Error("Refused");
      },
    });
    const first = mount({ storageKey: "private" });
    act(() => first.current.setView("cards"));
    expect(mount({ storageKey: "private" }).current.view).toBe("cards");
  });

  it("remembers in memory where there is no localStorage", () => {
    removeGlobals("localStorage");
    const first = mount({ storageKey: "phone" });
    act(() => first.current.setView("table"));
    expect(mount({ storageKey: "phone" }).current.view).toBe("table");
  });

  it("ignores anything it did not write", () => {
    for (const text of [null, "", "no json", "[]", "7", '{"hidden":"site"}'])
      expect(parseDisplayChoices(text)).toBeNull();
    expect(parseDisplayChoices('{"hidden":["a",3],"view":"map"}')).toEqual({
      hidden: ["a"],
      view: null,
    });
  });
});
