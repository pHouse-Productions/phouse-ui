import { describe, expect, it } from "vitest";
import {
  createScale,
  createTimeFormat,
  drawBar,
  drawLine,
  getValueTicks,
  placeTimeLabels,
  readPoints,
} from "./chartModel";

describe("chart model", () => {
  it("sorts points, keeps gaps, and leaves out times that are not real", () => {
    expect(
      readPoints([
        { time: 20, value: Number.NaN },
        { time: "soon", value: 1 },
        { time: new Date(10), value: 5 },
      ]),
    ).toEqual([
      { time: 10, value: 5 },
      { time: 20, value: null },
    ]);
  });

  it("reads a plain date as that day here", () => {
    expect(readPoints([{ time: "2026-03-12", value: 1 }])[0]?.time).toBe(
      new Date(2026, 2, 12).getTime(),
    );
  });

  it("picks round ticks that reach past the data", () => {
    expect(getValueTicks(0, 87)).toEqual([0, 25, 50, 75, 100]);
    expect(getValueTicks(99.3, 100)).toEqual([99.2, 99.4, 99.6, 99.8, 100]);
    expect(getValueTicks(-4, 3)).toEqual([-4, -2, 0, 2, 4]);
    expect(getValueTicks(0, 0)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    const flat = getValueTicks(50, 50);
    expect(flat[0]).toBeLessThan(50);
    expect(flat.at(-1)).toBeGreaterThan(50);
  });

  it("breaks a line at gaps and keeps a lone point as a dot", () => {
    const drawing = drawLine(
      [1, 2, null, 3].map((y, x) => ({ x, y })),
      9,
    );
    expect(drawing.line).toBe("M0 1L1 2");
    expect(drawing.area).toBe("M0 1L1 2L1 9L0 9Z");
    expect(drawing.dots).toEqual([{ x: 3, y: 3 }]);
  });

  it("draws bars up, down and not at all", () => {
    expect(drawBar(0, 10, 50, 20)).toContain("Q0 20 4 20");
    expect(drawBar(0, 10, 50, 80)).toContain("Q0 80 4 80");
    expect(drawBar(0, 10, 50, 50)).toBe("");
  });

  it("never lets time labels touch", () => {
    const times = [0, 1, 2, 50, 97, 98, 99, 100];
    const toX = createScale([0, 100], [0, 400]);
    const labels = placeTimeLabels(times, toX, 400, 60);
    expect(labels.map(({ time }) => time)).toEqual([0, 50, 98]);
    labels.forEach(({ left }, index) => {
      expect(left).toBeGreaterThanOrEqual(
        (labels[index - 1]?.left ?? -60) + 60,
      );
      expect(left).toBeLessThanOrEqual(340);
    });
  });

  it("names days without a clock when every point is a whole day", () => {
    const days = [new Date(2026, 2, 1), new Date(2026, 2, 2)].map(Number);
    expect(createTimeFormat(days)(days[0] ?? 0, "readout")).not.toContain(":");
    const hours = [new Date(2026, 2, 1, 9), new Date(2026, 2, 1, 10)].map(
      Number,
    );
    expect(createTimeFormat(hours)(hours[0] ?? 0, "axis")).toContain(":");
  });
});
