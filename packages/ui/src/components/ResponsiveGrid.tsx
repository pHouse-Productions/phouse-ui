import { Children, isValidElement, useState, type ReactNode } from "react";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive";
import { useSlots, type SlotProps } from "../theme/slots";
import { useTheme } from "../theme/ThemeProvider";
import {
  resolveBreakpoint,
  type Breakpoint,
  type SpacingToken,
} from "../tokens/scales";

export type GridColumns = Readonly<Partial<Record<Breakpoint, number>>>;

const sizes = ["sm", "md", "lg", "xl"] as const satisfies Breakpoint[];

/** A size with no count uses the next smaller one. The smallest is 1. */
export const resolveColumns = (
  columns: GridColumns,
  breakpoint: Breakpoint,
): number => {
  const size = sizes
    .slice(0, sizes.indexOf(breakpoint) + 1)
    .findLast((name) => columns[name] !== undefined);
  return Math.max(1, Math.floor((size && columns[size]) ?? 1));
};

/** The width a box really has, or the window's until it is measured. */
export const useOwnWidth = () => {
  const { width: windowWidth } = useResponsive();
  const [measured, setMeasured] = useState<number | null>(null);
  return {
    width: measured ?? windowWidth,
    onLayout: (event: { nativeEvent: { layout: { width: number } } }) =>
      setMeasured(event.nativeEvent.layout.width),
  };
};

export type ResponsiveGridProps = SlotProps<"ResponsiveGrid"> & {
  children: ReactNode;
  /** Columns from each width up. Defaults to 1, 2 from 768 and 3 from 1200. */
  columns?: GridColumns;
  gap?: SpacingToken;
  /**
   * What the breakpoints measure. Use `container` for a grid in a drawer or a
   * column, which is narrower than the window.
   */
  measure?: "window" | "container";
};

/** Equal columns that follow the available width. */
export const ResponsiveGrid = ({
  children,
  columns = { sm: 1, md: 2, xl: 3 },
  gap = "lg",
  measure = "window",
  styles: slotStyles,
  style,
}: ResponsiveGridProps) => {
  const { spacing } = useTheme();
  const slot = useSlots("ResponsiveGrid", slotStyles);
  const { width: windowWidth } = useResponsive();
  const own = useOwnWidth();
  const width = measure === "container" ? own.width : windowWidth;
  const count = resolveColumns(columns, resolveBreakpoint(width));
  const space = spacing[gap];
  return (
    <View
      style={slot("root", stretch, style)}
      onLayout={measure === "container" ? own.onLayout : undefined}
    >
      {/* Half a gap on each side of every cell. The row gives back the outer ones. */}
      <View style={[row, { marginHorizontal: -space / 2, rowGap: space }]}>
        {Children.toArray(children).map((child, index) => (
          <View
            key={isValidElement(child) ? child.key : index}
            style={slot("cell", {
              paddingHorizontal: space / 2,
              width: `${100 / count}%`,
            })}
          >
            {child}
          </View>
        ))}
      </View>
    </View>
  );
};

const stretch = { alignSelf: "stretch" } as const;
const row = { flexDirection: "row", flexWrap: "wrap" } as const;
