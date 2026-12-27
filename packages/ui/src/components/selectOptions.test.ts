import { describe, expect, it } from "vitest";
import { filterOptions, moveActive } from "./selectOptions";

const options = [
  { value: "a", label: "Electrical", description: "Power and lighting" },
  { value: "b", label: "Mechanical", meta: "HVAC", disabled: true },
  { value: "c", label: "Finishes" },
];

describe("filterOptions", () => {
  it("matches label, description and meta, ignoring case and padding", () => {
    expect(filterOptions(options, " LIGHT ").map((o) => o.value)).toEqual([
      "a",
    ]);
    expect(filterOptions(options, "hvac").map((o) => o.value)).toEqual(["b"]);
    expect(filterOptions(options, "")).toHaveLength(3);
    expect(filterOptions(options, "zzz")).toEqual([]);
  });
});

describe("moveActive", () => {
  it("skips disabled options and wraps", () => {
    expect(moveActive(options, 0, 1)).toBe(2);
    expect(moveActive(options, 2, 1)).toBe(0);
    expect(moveActive(options, 0, -1)).toBe(2);
    expect(moveActive(options, -1, 1)).toBe(0);
    expect(moveActive(options, -1, -1)).toBe(2);
  });

  it("returns -1 when nothing can be active", () => {
    expect(moveActive([], 0, 1)).toBe(-1);
    expect(moveActive([{ disabled: true }], 0, 1)).toBe(-1);
  });
});
