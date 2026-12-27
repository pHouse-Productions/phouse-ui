// @vitest-environment happy-dom
import { act, StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  RecordTable,
  UIProvider,
  type RecordColumn,
  type RecordTableProps,
} from "../index";
import { getTestId, queryTestId } from "../testing/queries";
import { press, render, setWindowWidth } from "../testing/render";

type Account = { id: string; name: string; total: number; depth: number };
const rows: Account[] = [
  { id: "1", name: "Income", total: 900, depth: 0 },
  { id: "2", name: "Sales", total: 900, depth: 1 },
];
const columns: RecordColumn<Account>[] = [
  { key: "name", header: "Account", value: (row) => row.name },
  { key: "code", header: "Code", value: (row) => row.id },
  { key: "total", header: "Total", kind: "money", value: (row) => row.total },
];
const show = (props: Partial<RecordTableProps<Account>> = {}, width = 1280) => {
  setWindowWidth(width);
  return render(
    <StrictMode>
      <UIProvider>
        <RecordTable
          aria-label="Accounts"
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          {...props}
        />
      </UIProvider>
    </StrictMode>,
  );
};
const all = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
];
const bodyRows = () => all('[role="row"]').slice(1);

/** Clicks, and says whether the browser would follow the link. */
const click = (element: HTMLElement, init: MouseEventInit = {}) => {
  let follows = false;
  // The page is the last to hear of it. It stops the test from going anywhere.
  const watch = (event: Event) => {
    follows = !event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener("click", watch);
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  act(() => {
    element.dispatchEvent(event);
  });
  window.removeEventListener("click", watch);
  // React Native Web stops the click before it gets to the page.
  return follows || !event.defaultPrevented;
};
afterEach(() => {
  expect(all("button a, a button, a a, button button")).toEqual([]);
});

describe("getRowLabel", () => {
  const getRowLabel = (row: Account) => `Open ${row.name}`;
  it("names plain rows", () => {
    show({ getRowLabel, onRowPress: vi.fn() });
    expect(bodyRows().map((row) => row.getAttribute("aria-label"))).toEqual([
      "Open Income",
      "Open Sales",
    ]);
  });
  it("names rows that cannot be pressed", () => {
    show({ getRowLabel });
    expect(bodyRows()[0]?.getAttribute("aria-label")).toBe("Open Income");
  });
  it("names the part that opens a split row", () => {
    show({ getRowLabel, onRowPress: vi.fn(), selectable: true });
    expect(getTestId("record-open").getAttribute("aria-label")).toBe(
      "Open Income",
    );
  });
});

describe("getRowHref", () => {
  const getRowHref = (row: Account) => `/accounts/${row.id}`;
  const getRowLabel = (row: Account) => `Open ${row.name}`;

  describe.each([
    { layout: "a table", width: 1280, props: {} },
    { layout: "a table with boxes", width: 1280, props: { selectable: true } },
    { layout: "cards", width: 390, props: {} },
    { layout: "cards with boxes", width: 390, props: { selectable: true } },
  ])("in $layout", ({ width, props }) => {
    it("draws links that leave new tabs to the browser", () => {
      const onRowPress = vi.fn();
      show({ ...props, getRowHref, getRowLabel, onRowPress }, width);
      const links = all("a[href]");
      expect(links.map((link) => link.getAttribute("href"))).toEqual([
        "/accounts/1",
        "/accounts/2",
      ]);
      const [first] = links;
      if (!first) throw new Error("No link");
      expect(first.getAttribute("aria-label")).toBe("Open Income");
      for (const init of [
        { ctrlKey: true },
        { metaKey: true },
        { shiftKey: true },
      ])
        expect(click(first, init)).toBe(true);
      expect(onRowPress).not.toHaveBeenCalled();
      expect(click(first)).toBe(false);
      expect(onRowPress).toHaveBeenCalledExactlyOnceWith(rows[0]);
    });

    it("follows the link itself without onRowPress", () => {
      show({ ...props, getRowHref }, width);
      const [first] = all("a[href]");
      if (!first) throw new Error("No link");
      expect(click(first)).toBe(true);
    });
  });

  it("keeps the rows of the table", () => {
    show({ getRowHref });
    expect(bodyRows()).toHaveLength(2);
    expect(bodyRows()[0]?.querySelectorAll('[role="cell"]')).toHaveLength(3);
  });

  it("leaves a row without an address as it was", () => {
    const onRowPress = vi.fn();
    show({
      getRowHref: (row) => (row.id === "1" ? "/accounts/1" : undefined),
      onRowPress,
    });
    expect(all("a[href]")).toHaveLength(1);
    press(bodyRows()[1]);
    expect(onRowPress).toHaveBeenCalledExactlyOnceWith(rows[1]);
  });
});

describe("getRowDepth", () => {
  const getRowDepth = (row: Account) => row.depth;
  it("indents the title only, and keeps the columns in line", () => {
    show({ getRowDepth });
    const indents = all('[data-testid="record-indent"]');
    expect(indents).toHaveLength(1);
    expect(indents[0]?.style.paddingLeft).toBe("20px");
    expect(indents[0]?.textContent).toBe("Sales");
    const widths = bodyRows().map((row) =>
      [...row.querySelectorAll<HTMLElement>('[role="cell"]')].map(
        (cell) => cell.style.minWidth,
      ),
    );
    expect(widths[0]).toEqual(widths[1]);
  });
  it("indents a whole card, up to a limit", () => {
    show({ getRowDepth: (row) => row.depth * 9 }, 390);
    expect(
      all('[data-testid="record-card"]').map((card) => card.style.marginLeft),
    ).toEqual(["", "64px"]);
  });
  it("reads a depth that is not a number as the top", () => {
    show({ getRowDepth: () => Number.NaN });
    expect(queryTestId("record-indent")).toBeNull();
  });
});

describe("summaryRow", () => {
  const summaryRow = { name: "Total", total: "$1,800" };
  it("puts each total under its column", () => {
    show({ summaryRow, selectable: true, rowActions: () => null });
    const totals = getTestId("record-totals");
    expect(totals.getAttribute("role")).toBe("row");
    expect(totals.parentElement?.getAttribute("role")).toBe("table");
    expect([...totals.children].map((cell) => cell.textContent)).toEqual([
      "", // the box
      "Total",
      "",
      "$1,800",
      "", // the actions
    ]);
    expect(totals.querySelector('[role="rowheader"]')?.textContent).toBe(
      "Total",
    );
    expect(totals.children).toHaveLength(bodyRows()[0]?.children.length ?? 0);
  });
  it("leaves out hidden columns", () => {
    show({
      summaryRow,
      display: {
        columnOptions: [],
        hiddenColumns: ["total"],
        toggleColumn: () => undefined,
        view: null,
        setView: () => undefined,
        isCustomized: true,
        reset: () => undefined,
      },
    });
    expect(getTestId("record-totals").textContent).toBe("Total");
  });
  it("is a card of its own on a phone", () => {
    show({ summaryRow }, 390);
    const totals = getTestId("record-totals");
    expect(totals.getAttribute("aria-label")).toBe("Total");
    expect(totals.textContent).toBe("TotalTotal$1,800");
    expect(getTestId("record-cards").contains(totals)).toBe(false);
  });
  it("goes away with the rows", () => {
    show({ summaryRow, rows: [] });
    expect(queryTestId("record-totals")).toBeNull();
  });
});
