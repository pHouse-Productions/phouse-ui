import { type SlotProps } from "../theme/slots.js";
import { type StatusTone } from "../tokens/theme.js";
export type SparklineProps = SlotProps<"Sparkline"> & {
    /** Evenly spaced, oldest first. Null leaves a gap. */
    values: readonly (number | null)[];
    tone?: StatusTone;
    /** Your own color, over `tone`. */
    color?: string;
    /** Adds a light fill under the line. */
    area?: boolean;
    /** Pixels, or "fill" for all the room there is. */
    width?: number | "fill";
    height?: number;
    /** The scale reaches at least this low and this high, such as 0 and 100. */
    min?: number;
    max?: number;
    /** Defaults to a summary, such as "Trend from 12 to 18, lowest 9, highest 20". */
    "aria-label"?: string;
    testID?: string;
};
/** A small line that shows a direction, for a table cell or beside a figure. */
export declare const Sparkline: ({ values, tone, color, area, width, height, min, max, "aria-label": ariaLabel, testID, styles: slotStyles, style, }: SparklineProps) => import("react").JSX.Element;
