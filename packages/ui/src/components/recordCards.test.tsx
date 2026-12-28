// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  Badge,
  FilterBar,
  RecordTable,
  Text,
  UIProvider,
  useFilterBar,
  useTableDisplay,
  type RecordColumn,
  type RecordTableProps,
} from "../index";
import { getRole, getTestId, queryTestId, wait } from "../testing/queries";
import { press, render, setWindowWidth } from "../testing/render";

type Job = {
  id: string;
  name: string;
  site: string;
  status: string;
  due: string;
  hours: number;
};
const rows: Job[] = [
  {
    id: "J-1",
    name: "Replace fan",
    site: "Mill Row",
    status: "Scheduled",
    due: "Mar 18",
    hours: 2,
  },
  {
    id: "J-2",
    name: "Test pump",
    site: "",
    status: "Late",
    due: "Mar 2",
    hours: 1.5,
  },
];
const columns: RecordColumn<Job>[] = [
  { key: "name", header: "Job", value: (job) => job.name, mobile: "title" },
  { key: "id", header: "Number", value: (job) => job.id, mobileLabel: "" },
  { key: "site", header: "Site", value: (job) => job.site, mobile: "subtitle" },
  {
    key: "status",
    header: "Status",
    value: (job) => job.status,
    render: (job) => <Badge>{job.status}</Badge>,
    mobile: "status",
  },
  {
    key: "due",
    header: "Scheduled",
    value: (job) => job.due,
    render: (job) => (
      <Text tone={job.status === "Late" ? "danger" : "muted"} testID="due">
        {job.due}
      </Text>
    ),
  },
  {
    key: "hours",
    header: "Hours",
    value: (job) => job.hours,
    render: (job) => job.hours.toFixed(2),
    renderMobile: (job) => `${job.hours.toFixed(2)} h`,
    mobile: "value",
  },
];
type Props = Partial<RecordTableProps<Job>>;
const table = (props: Props = {}) => (
  <RecordTable
    aria-label="Jobs"
    rows={rows}
    columns={columns}
    getRowId={(job) => job.id}
    {...props}
  />
);
const cards = () =>
  [...document.querySelectorAll('[data-testid="record-card"]')].map(
    ({ textContent }) => textContent,
  );

describe("cards on a phone", () => {
  beforeEach(() => setWindowWidth(390));

  it("draws a column's own content, and renderMobile before render", () => {
    render(<UIProvider>{table()}</UIProvider>);
    expect(cards()[0]).toContain("2.00 h");
    expect(cards()[1]).toContain("1.50 h");
    const [first, second] = [
      ...document.querySelectorAll('[data-testid="due"]'),
    ];
    expect(second && getComputedStyle(second).color).not.toBe(
      first && getComputedStyle(first).color,
    );
  });

  it("does not repeat the status as a label", () => {
    render(<UIProvider>{table()}</UIProvider>);
    expect(cards()[0]?.match(/Scheduled/g)).toHaveLength(1);
    expect(cards()[1]).toContain("Scheduled");
  });

  it("puts the sort beside the count, not in a bar of its own", async () => {
    render(
      <UIProvider>
        {table({ initialSort: { key: "name", direction: "asc" } })}
      </UIProvider>,
    );
    expect(getTestId("record-sort").textContent).toContain("Sorted by Job");
    press(getTestId("record-sort"));
    await wait();
    press(getTestId("sort-hours"));
    expect(getTestId("record-sort").textContent).toContain("Hours");
    expect(cards()[0]).toContain("Test pump");
  });

  it("sorts at the top of the filter sheet", async () => {
    const Screen = () => {
      const filters = useFilterBar<Job>({
        facets: [
          {
            key: "status",
            label: "Status",
            options: [{ value: "Late", label: "Late" }],
            value: (job) => job.status,
          },
        ],
      });
      return (
        <UIProvider>
          <FilterBar filters={filters} />
          {table({ filterState: filters })}
        </UIProvider>
      );
    };
    render(<Screen />);
    press(getTestId("record-sort"));
    await wait();
    const rowsOf = [
      ...document.querySelectorAll('[data-testid^="filter-row-"]'),
    ].map((row) => row.getAttribute("data-testid"));
    expect(rowsOf).toEqual(["filter-row-sort", "filter-row-status"]);
    press(getTestId("filter-row-sort"));
    await wait();
    press(getTestId("sort-name"));
    await wait();
    expect(getTestId("record-sort").textContent).toContain("Job");
  });
});

describe("columns and views", () => {
  const Screen = (props: Props) => {
    const display = useTableDisplay({ columns, storageKey: "test-jobs" });
    return <UIProvider>{table({ display, ...props })}</UIProvider>;
  };
  const headers = () =>
    [...document.querySelectorAll('[role="columnheader"]')].map(
      ({ textContent }) => textContent,
    );
  beforeEach(() => localStorage.clear());

  it("hides a column and remembers it", async () => {
    const view = render(<Screen />);
    expect(headers()).toContain("Site");
    press(getTestId("table-columns"));
    await wait();
    press(getTestId("column-site"));
    expect(headers()).not.toContain("Site");
    press(getTestId("column-name"));
    expect(headers()).toContain("Job");
    view.rerender(null);
    view.rerender(<Screen />);
    expect(headers()).not.toContain("Site");
    press(getTestId("table-columns"));
    await wait();
    press(getTestId("display-reset"));
    expect(headers()).toContain("Site");
  });

  it("switches a wide table to cards and back", () => {
    render(<Screen />);
    expect(queryTestId("record-cards")).toBeNull();
    press(getRole("radio", "Cards"));
    expect(cards()).toHaveLength(2);
    press(getRole("radio", "Table"));
    expect(queryTestId("record-cards")).toBeNull();
  });

  it("refreshes from the toolbar, once at a time", () => {
    const onRefresh = vi.fn();
    const view = render(<Screen onRefresh={onRefresh} />);
    press(getTestId("table-refresh"));
    expect(onRefresh).toHaveBeenCalledTimes(1);
    view.rerender(<Screen onRefresh={onRefresh} refreshing />);
    press(getTestId("table-refresh"));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});

describe("Badge", () => {
  const dots = (theme?: "flex", dot?: boolean) => {
    const { container } = render(
      <UIProvider>
        <Badge dot={dot} styles={theme && { dot: { display: theme } }}>
          Late
        </Badge>
      </UIProvider>,
    );
    return (
      container.querySelectorAll('[style*="height: 6px"], .dot').length +
      [...container.querySelectorAll("*")].filter(
        (item) => getComputedStyle(item).width === "6px",
      ).length
    );
  };

  it("has a dot when asked for, or when the theme shows one", () => {
    expect(dots()).toBe(0);
    expect(dots(undefined, true)).toBeGreaterThan(0);
    expect(dots("flex")).toBeGreaterThan(0);
    expect(dots("flex", false)).toBe(0);
  });
});

describe("rowActionsPlacement", () => {
  beforeEach(() => setWindowWidth(390));
  const margins = () => {
    const { marginTop, marginRight } = getComputedStyle(
      getTestId("row-menu").parentElement as HTMLElement,
    );
    return [marginTop, marginRight].map((margin) => parseFloat(margin) || 0);
  };
  const withMenu = (props: Props = {}) => (
    <UIProvider>
      {table({
        rows: rows.slice(0, 1),
        rowActions: () => <Text testID="row-menu">Menu</Text>,
        ...props,
      })}
    </UIProvider>
  );

  it("reaches into the corner by default, and stays inside with inline", () => {
    const { rerender } = render(withMenu());
    expect(margins().every((margin) => margin < 0)).toBe(true);
    rerender(withMenu({ rowActionsPlacement: "inline" }));
    expect(margins()).toEqual([0, 0]);
  });
});
