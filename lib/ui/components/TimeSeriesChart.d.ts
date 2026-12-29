import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import { type ChartSeries } from "./chartModel.js";
export type TimeSeriesChartProps = SlotProps<"TimeSeriesChart"> & {
    /** What the chart shows, such as "Response time per server". */
    "aria-label": string;
    /**
     * One line or set of bars each. Give them the same times, because the figures
     * above the plot are for one time.
     */
    series: readonly ChartSeries[];
    /** Bars suit totals per hour or day, and always start at zero. */
    variant?: "line" | "bar";
    /** Adds a light fill under lines. */
    area?: boolean;
    /** Of the plot and the times under it. The figures above come on top. */
    height?: number;
    /** The axis reaches at least this low and this high, such as 0 and 100. */
    min?: number;
    max?: number;
    /** Such as `(value) => `${value} ms``. */
    formatValue?: (value: number) => string;
    /** Short words under the axis, and complete ones beside the figures. */
    formatTime?: (time: number, place: "axis" | "readout") => string;
    /** Without points this shows a placeholder. Otherwise the old points fade. */
    loading?: boolean;
    /** Shown when there is nothing to draw. */
    empty?: ReactNode;
    testID?: string;
};
/**
 * Lines or bars over time. Point at the plot, drag over it, or use the arrow keys to
 * read the figures of one time. They show above the plot, where no finger covers them.
 */
export declare const TimeSeriesChart: ({ "aria-label": ariaLabel, series, variant, area, height, min, max, formatValue, formatTime, loading, empty, testID, styles: slotStyles, style, }: TimeSeriesChartProps) => import("react").JSX.Element;
