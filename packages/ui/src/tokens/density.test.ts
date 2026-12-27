import { describe, expect, it } from "vitest";
import { densityNames, getDensityScale } from "./density";
import { getControlHeight } from "./scales";

describe("density", () => {
  it("keeps the original heights when no density is given", () => {
    const sizes = ["sm", "md", "lg"] as const;
    expect(sizes.map((size) => getControlHeight(size, false))).toEqual([
      32, 40, 48,
    ]);
    expect(sizes.map((size) => getControlHeight(size, true))).toEqual([
      44, 44, 52,
    ]);
  });

  it.each(densityNames)("%s keeps 44px touch targets", (density) => {
    const { row, touch } = getDensityScale(density);
    for (const height of [...Object.values(touch), row.touch])
      expect(height).toBeGreaterThanOrEqual(44);
  });

  it("shrinks below compact for a mouse only", () => {
    const [dense, compact] = [
      getDensityScale("dense"),
      getDensityScale("compact"),
    ];
    expect(dense.pointer.md).toBeLessThan(compact.pointer.md);
    expect(dense.tableRow).toBeLessThan(compact.tableRow);
    expect(dense.bar).toBeGreaterThanOrEqual(44);
  });

  it("grows from compact to spacious", () => {
    const [compact, regular, spacious] = [
      getDensityScale("compact"),
      getDensityScale("regular"),
      getDensityScale("spacious"),
    ];
    for (const measure of [
      (scale: typeof compact) => scale.pointer.md,
      (scale: typeof compact) => scale.row.pointer,
      (scale: typeof compact) => scale.tableRow,
      (scale: typeof compact) => scale.space(16),
    ]) {
      expect(measure(compact)).toBeLessThan(measure(regular));
      expect(measure(regular)).toBeLessThan(measure(spacious));
    }
  });
});
