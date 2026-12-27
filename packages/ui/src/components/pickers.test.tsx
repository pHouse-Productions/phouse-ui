// @vitest-environment happy-dom
import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  DateField,
  DateRangeFilter,
  FilterBar,
  RecordForm,
  TimeField,
  UIProvider,
  useFilterBar,
  type DateFieldProps,
  type DateRangeFilterProps,
  type DateRangeValue,
  type TimeFieldProps,
} from "../index";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import {
  focus,
  press,
  pressKey,
  render,
  setWindowWidth,
} from "../testing/render";

const today = "2026-03-12";
const key = (name: string) =>
  pressKey(name, document.activeElement ?? document.body);
const focused = () => document.activeElement?.getAttribute("data-testid");
const open = async (id: string) => {
  press(getTestId(id));
  await wait();
};

describe("DateField", () => {
  const mount = (props: Partial<DateFieldProps> = {}) => {
    const onValueChange = vi.fn();
    const Host = () => {
      const [value, setValue] = useState(props.value ?? null);
      return (
        <DateField
          label="Due"
          testID="due"
          today={today}
          {...props}
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
        />
      );
    };
    render(
      <UIProvider>
        <Host />
      </UIProvider>,
    );
    return onValueChange;
  };

  it("picks a day and shows it in words", async () => {
    const onValueChange = mount();
    await open("due");
    press(getTestId("day-2026-03-20"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2026-03-20");
    expect(getTestId("due").textContent).toBe("Mar 20, 2026");
  });

  it("moves through the calendar with the keyboard", async () => {
    const onValueChange = mount({ value: "2024-02-28" });
    focus(getTestId("due"));
    await open("due");
    expect(focused()).toBe("day-2024-02-28");
    key("ArrowRight");
    expect(focused()).toBe("day-2024-02-29");
    key("ArrowDown");
    expect(focused()).toBe("day-2024-03-07");
    expect(getTestId("calendar-title").textContent).toBe("March 2024");
    key("PageUp");
    expect(focused()).toBe("day-2024-02-07");
    key("Home");
    expect(focused()).toBe("day-2024-02-04");
    key("Escape");
    expect(document.activeElement).toBe(getTestId("due"));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("blocks days outside the limits", async () => {
    const onValueChange = mount({ min: "2026-03-10", max: "2026-03-14" });
    await open("due");
    press(getTestId("day-2026-03-09"));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(getRole("button", "Next month").getAttribute("aria-disabled")).toBe(
      "true",
    );
  });

  it("clears, and steps from today while empty", () => {
    const onValueChange = mount({
      value: "2026-01-01",
      clearable: true,
      stepper: true,
    });
    press(getRole("button", "Previous day"));
    expect(onValueChange).toHaveBeenLastCalledWith("2025-12-31");
    press(getRole("button", "Clear due"));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(queryRole("button", "Clear due")).toBeUndefined();
    press(getRole("button", "Next day"));
    expect(onValueChange).toHaveBeenLastCalledWith(today);
    expect(document.querySelector("button button")).toBeNull();
  });
});

describe("TimeField", () => {
  const mount = (props: Partial<TimeFieldProps> = {}) => {
    const onValueChange = vi.fn();
    render(
      <UIProvider>
        <TimeField
          label="Start"
          testID="start"
          value={null}
          onValueChange={onValueChange}
          {...props}
        />
      </UIProvider>,
    );
    return onValueChange;
  };
  const options = () =>
    [...document.querySelectorAll('[role="option"]')].map((option) =>
      option.getAttribute("aria-label"),
    );

  it("lists dotless times and stores 24-hour ones", async () => {
    const onValueChange = mount({
      min: "11:30",
      max: "13:00",
      stepMinutes: 30,
    });
    await open("start");
    expect(options()).toEqual(["11:30 AM", "12:00 PM", "12:30 PM", "1:00 PM"]);
    press(getRole("option", "1:00 PM"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("13:00");
  });

  it("starts at the morning and works from the keyboard", async () => {
    const onValueChange = mount();
    focus(getTestId("start"));
    key("ArrowDown");
    await wait();
    key("ArrowDown");
    key("Enter");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("09:15");
  });

  it("keeps a saved time that falls between two steps", async () => {
    mount({ value: "09:07", min: "09:00", max: "09:15" });
    expect(getTestId("start").textContent).toBe("9:07 AM");
    await open("start");
    expect(options()).toEqual(["9:00 AM", "9:07 AM", "9:15 AM"]);
  });
});

describe("DateRangeFilter", () => {
  const mount = (props: Partial<DateRangeFilterProps> = {}) => {
    const seen: DateRangeValue[] = [];
    const Host = () => {
      const [value, setValue] = useState(
        props.value ?? { start: null, end: null },
      );
      return (
        <DateRangeFilter
          label="Due"
          testID="due"
          today={today}
          {...props}
          value={value}
          onValueChange={(next) => {
            seen.push(next);
            setValue(next);
          }}
        />
      );
    };
    render(
      <UIProvider>
        <Host />
      </UIProvider>,
    );
    return seen;
  };
  const isPressed = (name: string) =>
    getRole("button", name).getAttribute("aria-pressed");

  it("applies a preset, marks it and names it", async () => {
    const seen = mount();
    await open("due");
    press(getRole("button", "Last 7 days"));
    expect(seen.at(-1)).toEqual({ start: "2026-03-06", end: today });
    expect(isPressed("Last 7 days")).toBe("true");
    expect(isPressed("Last 30 days")).toBe("false");
    expect(getTestId("due").textContent).toBe("Last 7 days");
  });

  it("marks the preset a person tapped when two mean the same days", async () => {
    // A Saturday, so the week so far is also the last 7 days.
    mount({ today: "2026-03-14" });
    await open("due");
    press(getRole("button", "Last 7 days"));
    expect(isPressed("Last 7 days")).toBe("true");
    expect(isPressed("This week")).toBe("false");
  });

  it("picks two days, and opens a side again", async () => {
    const seen = mount();
    await open("due");
    press(getTestId("day-2026-03-10"));
    expect(seen.at(-1)).toEqual({ start: "2026-03-10", end: null });
    press(getTestId("day-2026-03-18"));
    expect(seen.at(-1)).toEqual({ start: "2026-03-10", end: "2026-03-18" });
    press(getRole("button", "Clear the first day"));
    expect(seen.at(-1)).toEqual({ start: null, end: "2026-03-18" });
    expect(getTestId("due").textContent).toBe("Until Mar 18, 2026");
  });

  it("steps a range by its length, and not an open one", () => {
    const seen = mount({ value: { start: "2026-03-06", end: today } });
    press(getRole("button", "Next range"));
    expect(seen.at(-1)).toEqual({ start: "2026-03-13", end: "2026-03-19" });
  });

  it("steps by the days you say, also with an open side", () => {
    const seen = mount({
      stepDays: 7,
      value: { start: "2026-03-01", end: null },
    });
    press(getRole("button", "Next 7 days"));
    expect(seen.at(-1)).toEqual({ start: "2026-03-08", end: null });
    press(getRole("button", "Previous 7 days"));
    expect(seen.at(-1)).toEqual({ start: "2026-03-01", end: null });
  });

  it("steps an open start, and a single day, by the days you say", () => {
    const seen = mount({ stepDays: 7, value: { start: null, end: today } });
    press(getRole("button", "Next 7 days"));
    expect(seen.at(-1)).toEqual({ start: null, end: "2026-03-19" });
    const days = mount({
      label: "Day",
      stepDays: 2,
      mode: "day",
      value: { start: today, end: today },
    });
    press(getRole("button", "Next 2 days"));
    expect(days.at(-1)).toEqual({ start: "2026-03-14", end: "2026-03-14" });
  });

  it.each([
    ["day", { start: "2026-03-13", end: "2026-03-13" }],
    ["anchor", { start: "2026-03-13", end: null }],
  ] as const)("steps by a day in %s mode", (mode, expected) => {
    const seen = mount({ mode, value: { start: today, end: null } });
    press(getRole("button", "Next day"));
    expect(seen.at(-1)).toEqual(expected);
  });
});

describe("a date range in a FilterBar", () => {
  type Job = { id: string; due: string | null };
  const jobs: Job[] = [
    { id: "a", due: "2026-03-10" },
    { id: "b", due: "2026-02-01" },
    { id: "c", due: null },
  ];
  const Host = () => {
    const filters = useFilterBar<Job>({
      facets: [
        {
          key: "due",
          label: "Due",
          type: "dateRange",
          value: (job) => job.due,
          today,
        },
      ],
    });
    return (
      <>
        <FilterBar filters={filters} />
        <span data-testid="matches">
          {filters
            .filterRows(jobs)
            .map(({ id }) => id)
            .join()}
        </span>
        <span data-testid="selection">{JSON.stringify(filters.selection)}</span>
      </>
    );
  };

  it.each([1280, 390])("filters and shows one chip at %i", async (width) => {
    setWindowWidth(width);
    render(
      <UIProvider>
        <Host />
      </UIProvider>,
    );
    expect(getTestId("matches").textContent).toBe("a,b,c");
    if (width < 768) await open("filter-tray-open");
    await open(width < 768 ? "filter-row-due" : "filter-due");
    press(getRole("button", "Last 7 days"));
    expect(getTestId("matches").textContent).toBe("a");
    expect(getTestId("selection").textContent).toBe(
      '{"due":["2026-03-06..2026-03-12"]}',
    );
    // A wide screen clears it on its chip. A phone lists it under the search.
    press(
      width < 768
        ? getRole("button", "Remove filter Due: Mar 6 – Mar 12, 2026")
        : getTestId("filter-due-clear"),
    );
    expect(getTestId("matches").textContent).toBe("a,b,c");
  });
});

describe("dates and times in a RecordForm", () => {
  it("asks for missing ones and submits plain strings", async () => {
    const onSubmit = vi.fn();
    render(
      <UIProvider>
        <RecordForm
          schema={z.object({
            day: z.iso.date(),
            time: z.iso.time({ precision: -1 }),
            follow: z.iso.date().nullable(),
          })}
          fields={[
            { name: "day", label: "Day", type: "date", today, required: true },
            { name: "time", label: "Time", type: "time", required: true },
            { name: "follow", label: "Follow up", type: "date", today },
          ]}
          onSubmit={onSubmit}
        />
      </UIProvider>,
    );
    await act(async () => press(getTestId("form-submit")));
    expect(document.body.textContent).toContain("Choose a date");
    expect(document.body.textContent).toContain("Choose a time");
    await open("field-day");
    press(getTestId("day-2026-03-20"));
    await wait(200);
    await open("field-time");
    press(getRole("option", "2:15 PM"));
    await act(async () => press(getTestId("form-submit")));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      day: "2026-03-20",
      time: "14:15",
      follow: null,
    });
    expect(queryTestId("calendar")).toBeNull();
  });
});
