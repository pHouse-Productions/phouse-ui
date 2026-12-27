// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { resolveColumns } from "../components/ResponsiveGrid";
import { ResponsiveGrid, UIProvider } from "../index";
import { render, renderHook, setWindowWidth } from "../testing/render";
import { useBreakpoint } from "./useResponsive";

describe("useBreakpoint", () => {
  it.each([
    [390, "sm", true, false],
    [767, "sm", true, false],
    [768, "md", false, false],
    [959, "md", false, false],
    [960, "lg", false, true],
    [1199, "lg", false, true],
    [1200, "xl", false, true],
  ] as const)("reads %i as %s", (width, breakpoint, isCompact, isDesktop) => {
    setWindowWidth(width);
    expect(renderHook(useBreakpoint, undefined).current).toEqual({
      width,
      breakpoint,
      isCompact,
      isDesktop,
    });
  });
});

describe("ResponsiveGrid", () => {
  it("falls back to the next smaller size, then to one column", () => {
    expect(resolveColumns({ sm: 2, lg: 4 }, "md")).toBe(2);
    expect(resolveColumns({ sm: 2, lg: 4 }, "xl")).toBe(4);
    expect(resolveColumns({ md: 3 }, "sm")).toBe(1);
    expect(resolveColumns({ sm: 0 }, "sm")).toBe(1);
  });

  it("changes columns with the window and keeps its children", () => {
    const { container } = render(
      <UIProvider>
        <ResponsiveGrid columns={{ sm: 1, md: 2, xl: 4 }} gap="md">
          <input />
          {null}
          <input />
        </ResponsiveGrid>
      </UIProvider>,
    );
    const inputs = [...container.querySelectorAll("input")];
    const cells = () =>
      inputs.map(({ parentElement }) =>
        parentElement ? getComputedStyle(parentElement).width : null,
      );
    expect(cells()).toEqual(["25%", "25%"]);
    setWindowWidth(800);
    expect(cells()).toEqual(["50%", "50%"]);
    setWindowWidth(390);
    expect(cells()).toEqual(["100%", "100%"]);
    expect([...container.querySelectorAll("input")]).toEqual(inputs);
  });
});
