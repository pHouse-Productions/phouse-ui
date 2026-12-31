// @vitest-environment happy-dom
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  IconButton,
  RecordTable,
  UIProvider,
  type RecordTableProps,
} from "../index";
import X from "lucide-react-native/icons/x";
import { getRole } from "../testing/queries";
import { focus, pressKey, render, setWindowWidth } from "../testing/render";

type Job = { id: string };
const rows: Job[] = [{ id: "a" }, { id: "b" }, { id: "c" }];
type Props = Partial<RecordTableProps<Job>>;
const onChange = vi.fn();
const revealed: (string | null)[] = [];
const original = Reflect.get(HTMLElement.prototype, "scrollIntoView");

beforeEach(() => {
  onChange.mockReset();
  revealed.length = 0;
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    revealed.push(this.textContent);
  };
});
afterEach(() => {
  Object.assign(HTMLElement.prototype, { scrollIntoView: original });
});

const Host = (props: Props) => {
  const [active, setActive] = useState<string | null>(null);
  return (
    <UIProvider reducedMotion>
      <RecordTable
        aria-label="Jobs"
        rows={rows}
        columns={[{ key: "id", header: "Id", value: (row) => row.id }]}
        getRowId={(row) => row.id}
        getRowLabel={(row) => `Open ${row.id}`}
        activeRowId={active}
        onActiveRowChange={(id) => {
          onChange(id);
          setActive(id);
        }}
        {...props}
      />
    </UIProvider>
  );
};
const targets = () => [
  ...document.querySelectorAll<HTMLElement>("[data-record-focus]"),
];
const focusedIndex = () =>
  targets().findIndex((target) => target === document.activeElement);
const arrow = (key: string, init?: KeyboardEventInit) =>
  pressKey(key, document.activeElement ?? undefined, init);

describe("arrow keys between rows", () => {
  const press = { onRowPress: () => undefined };
  const cases: [string, Props][] = [
    ["rows that open", press],
    ["rows with links", { ...press, getRowHref: ({ id }) => `/${id}` }],
    ["rows with a box", { ...press, selectable: true }],
    ["plain rows", {}],
    ["plain rows with a box", { selectable: true }],
  ];
  describe.each([1280, 390])("at %ipx", (width) => {
    it.each(cases)("steps through %s", (_, props) => {
      setWindowWidth(width);
      render(<Host {...props} />);
      expect(targets()).toHaveLength(3);
      focus(targets()[0]!);
      arrow("ArrowDown");
      arrow("ArrowDown");
      expect(focusedIndex()).toBe(2);
      arrow("ArrowDown");
      arrow("ArrowUp");
      expect(focusedIndex()).toBe(1);
      expect(onChange.mock.calls).toEqual([["b"], ["c"], ["b"]]);
      const current = document.querySelectorAll('[aria-current="true"]');
      expect(current).toHaveLength(1);
      expect(current[0]?.textContent).toContain("b");
    });
  });

  it("leaves keys to what is inside a row, and to shortcuts", () => {
    render(
      <Host
        {...press}
        selectable
        rowActions={() => <IconButton icon={X} aria-label="More" />}
        columns={[
          {
            key: "id",
            header: "Id",
            value: (row) => row.id,
            render: (row) => <input aria-label={`Note ${row.id}`} />,
          },
        ]}
      />,
    );
    const inner = [
      getRole("button", "More"),
      getRole("checkbox", "Select Open a"),
      getRole("button", "Sort by Id"),
      document.querySelector<HTMLElement>('[aria-label="Note a"]')!,
    ];
    for (const element of inner) pressKey("ArrowDown", element);
    focus(targets()[0]!);
    arrow("ArrowDown", { altKey: true });
    arrow("ArrowDown", { shiftKey: true });
    arrow("Home");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("has one tab stop when the rows take the focus themselves", () => {
    render(<Host />);
    const stops = () => targets().map(({ tabIndex }) => tabIndex);
    expect(stops()).toEqual([0, -1, -1]);
    focus(targets()[0]!);
    arrow("ArrowDown");
    expect(stops()).toEqual([-1, 0, -1]);
  });

  it("is off by default", () => {
    render(<Host {...press} onActiveRowChange={undefined} />);
    expect(targets()).toHaveLength(0);
  });
});

describe("keepActiveRowVisible", () => {
  it.each([1280, 390])("scrolls to a new active row at %ipx", (width) => {
    setWindowWidth(width);
    const { rerender } = render(<Host activeRowId="c" keepActiveRowVisible />);
    expect(revealed).toEqual(["c"]);
    rerender(<Host activeRowId="c" keepActiveRowVisible />);
    expect(revealed).toEqual(["c"]);
    rerender(<Host activeRowId="a" keepActiveRowVisible />);
    rerender(<Host activeRowId={null} keepActiveRowVisible />);
    expect(revealed).toEqual(["c", "a"]);
  });

  it("waits for a row that loads later", () => {
    const { rerender } = render(
      <Host activeRowId="c" keepActiveRowVisible rows={rows.slice(0, 1)} />,
    );
    expect(revealed).toEqual([]);
    rerender(<Host activeRowId="c" keepActiveRowVisible />);
    expect(revealed).toEqual(["c"]);
  });

  it("does nothing by default, or where a view cannot scroll to itself", () => {
    const { rerender } = render(<Host activeRowId="c" />);
    expect(revealed).toEqual([]);
    Object.assign(HTMLElement.prototype, { scrollIntoView: undefined });
    rerender(<Host activeRowId="b" keepActiveRowVisible />);
    expect(revealed).toEqual([]);
  });
});
