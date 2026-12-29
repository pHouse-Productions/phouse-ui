// @vitest-environment happy-dom
import { act } from "react";
import { Platform } from "react-native";
import { describe, expect, it, vi } from "vitest";
import {
  Avatar,
  Sparkline,
  TimeSeriesChart,
  UIProvider,
  type TimeSeriesChartProps,
} from "../index";
import {
  hermesMissing,
  removeGlobals,
  restoreGlobals,
} from "../testing/globals";
import { getRole, getTestId, queryTestId, wait } from "../testing/queries";
import { pressKey, render, reportWidth } from "../testing/render";
import { getInitials } from "./Avatar";

describe("Avatar", () => {
  it("takes initials from the first and last words", () => {
    expect(
      ["Maria del Cruz", "  ada ", "Priya Shah (Ops)", "𝒜da 李", ""].map(
        getInitials,
      ),
    ).toEqual(["MC", "A", "PO", "𝒜李", ""]);
  });

  it("names the person and what the dot means, or stays quiet", () => {
    render(
      <UIProvider>
        <Avatar name="Ana Ruiz" status="success" statusLabel="Online" />
        <Avatar name="Ben Okoro" aria-label="" testID="quiet" />
      </UIProvider>,
    );
    expect(getRole("img", "Ana Ruiz, Online").textContent).toBe("AR");
    expect(getTestId("quiet").getAttribute("aria-hidden")).toBe("true");
  });

  it("falls back when a picture fails, and tries a new one", async () => {
    vi.stubGlobal(
      "Image",
      class {
        onerror?: () => void;
        onload?: () => void;
        set src(uri: string) {
          setTimeout(() =>
            uri.includes("bad") ? this.onerror?.() : this.onload?.(),
          );
        }
      },
    );
    const show = (uri: string) => (
      <UIProvider>
        <Avatar name="Ana Ruiz" uri={uri} testID="a" />
      </UIProvider>
    );
    const view = render(show("https://x.test/bad.png"));
    expect(getTestId("a").textContent).toBe("");
    await wait(20);
    expect(getTestId("a").textContent).toBe("AR");
    view.rerender(show("https://x.test/good.png"));
    await wait(20);
    expect(getTestId("a").textContent).toBe("");
    view.rerender(null);
    vi.unstubAllGlobals();
  });
});

describe("Sparkline", () => {
  it("sums itself up, and draws flat and empty values", () => {
    render(
      <UIProvider>
        <Sparkline values={[12, null, 9, 20, 18]} area testID="trend" />
        <Sparkline values={[5, 5, 5]} height={20} testID="flat" />
        <Sparkline values={[null]} testID="none" />
      </UIProvider>,
    );
    expect(getTestId("trend").getAttribute("aria-label")).toBe(
      "Trend from 12 to 18, lowest 9, highest 20",
    );
    expect(getTestId("trend").querySelectorAll("path")).toHaveLength(2);
    expect(getTestId("flat").querySelector("path")?.getAttribute("d")).toBe(
      "M3 10L48 10L93 10",
    );
    expect(getTestId("none").getAttribute("aria-label")).toBe("No data");
    expect(getTestId("none").querySelector("path")).toBeNull();
  });
});

describe("TimeSeriesChart", () => {
  const at = (hour: number) => new Date(2026, 2, 12, hour);
  const series = [
    {
      id: "api",
      label: "API",
      points: [120, 180, 90].map((value, hour) => ({ time: at(hour), value })),
    },
    {
      id: "web",
      label: "Web",
      points: [40, null, 60].map((value, hour) => ({ time: at(hour), value })),
    },
  ];
  const chart = (props: Partial<TimeSeriesChartProps> = {}) => (
    <UIProvider>
      <TimeSeriesChart
        aria-label="Response time"
        series={series}
        formatValue={(value) => `${value} ms`}
        formatTime={(time) => `${new Date(time).getHours()}h`}
        testID="chart"
        {...props}
      />
    </UIProvider>
  );
  const show = (props?: Partial<TimeSeriesChartProps>) => {
    const view = render(chart(props));
    reportWidth(getTestId("chart"), 500);
    return view;
  };
  const words = () => getTestId("chart-plot").getAttribute("aria-valuetext");
  const point = (type: string, clientX: number) =>
    act(() => {
      getTestId("chart-plot").dispatchEvent(
        new PointerEvent(type, { clientX, pointerType: "mouse" }),
      );
    });

  it("reads out the latest time, then the one pointed at", () => {
    show();
    expect(words()).toBe("2h, API 90 ms, Web 60 ms");
    point("pointermove", 0);
    expect(words()).toBe("0h, API 120 ms, Web 40 ms");
    expect(getTestId("chart-readout").textContent).toContain("120 ms");
    expect(getTestId("chart-plot").querySelectorAll("circle").length).toBe(4);
    point("pointerleave", 0);
    expect(words()).toBe("2h, API 90 ms, Web 60 ms");
  });

  it("moves with the arrow keys and says where data is missing", () => {
    show();
    const plot = getTestId("chart-plot");
    pressKey("ArrowLeft", plot);
    expect(words()).toBe("1h, API 180 ms, Web No data");
    pressKey("Home", plot);
    pressKey("ArrowLeft", plot);
    expect(plot.getAttribute("aria-valuenow")).toBe("0");
  });

  it("draws on a phone without browser globals", () => {
    Platform.OS = "ios";
    removeGlobals(...hermesMissing, "PointerEvent");
    const view = show();
    expect(words()).toContain("API 90 ms");
    view.rerender(null);
    restoreGlobals();
  });

  it("starts bars at zero", () => {
    show({ variant: "bar" });
    expect(getTestId("chart").textContent).toContain("0 ms50 ms100 ms");
    expect(getTestId("chart-plot").querySelectorAll("path")).toHaveLength(2);
  });

  it("shows loading and empty, and keeps old points while it refreshes", () => {
    const view = show({ series: [], loading: true });
    expect(queryTestId("chart-plot")).toBeNull();
    expect(
      document.querySelector('[aria-label="Loading Response time"]'),
    ).not.toBeNull();
    view.rerender(chart({ series: [] }));
    expect(getTestId("chart").textContent).toBe("No data for this period");
    view.rerender(chart({ loading: true }));
    expect(getTestId("chart").getAttribute("aria-busy")).toBe("true");
    expect(queryTestId("chart-plot")).not.toBeNull();
  });
});
