import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import { type Breakpoint, type SpacingToken } from "../tokens/scales.js";
export type GridColumns = Readonly<Partial<Record<Breakpoint, number>>>;
/** A size with no count uses the next smaller one. The smallest is 1. */
export declare const resolveColumns: (columns: GridColumns, breakpoint: Breakpoint) => number;
/** The width a box really has, or the window's until it is measured. */
export declare const useOwnWidth: () => {
    width: number;
    onLayout: (event: {
        nativeEvent: {
            layout: {
                width: number;
            };
        };
    }) => void;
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
export declare const ResponsiveGrid: ({ children, columns, gap, measure, styles: slotStyles, style, }: ResponsiveGridProps) => import("react").JSX.Element;
