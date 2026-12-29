import type { StatusTone } from "../tokens/theme.js";
export type ChartPoint = {
    /**
     * A `Date`, milliseconds since 1970, or an ISO string. A plain `YYYY-MM-DD` is that
     * day where the person is, not midnight in UTC.
     */
    time: Date | number | string;
    /** Null leaves a gap, such as while a server did not answer. */
    value: number | null;
};
export type ChartSeries = {
    id: string;
    label: string;
    points: readonly ChartPoint[];
    /** Defaults to a different tone for each of the first five series. */
    tone?: StatusTone;
    /** Your own color, over `tone`. Take it from the theme, so it fits light and dark. */
    color?: string;
};
type TimedValue = {
    time: number;
    value: number | null;
};
type Position = {
    x: number;
    y: number | null;
};
type Scale = (value: number) => number;
export declare const isNumber: (value: number | null | undefined) => value is number;
/** Lowest and highest, or null when nothing is a number. */
export declare const getExtent: (values: readonly (number | null | undefined)[]) => {
    low: number;
    high: number;
} | null;
/** Points in order of time. A point without a real time is left out. */
export declare const readPoints: (points: readonly ChartPoint[]) => TimedValue[];
/** Round figures that reach past both ends, about four steps apart. */
export declare const getValueTicks: (low: number, high: number) => number[];
/** Maps a range of values to a range of pixels. An empty range lands in the middle. */
export declare const createScale: (from: readonly [number, number], to: readonly [number, number]) => Scale;
/**
 * SVG paths for a line, broken at every gap, and for the area down to `base`.
 * A point with a gap on both sides has no line, so it comes back as a dot.
 */
export declare const drawLine: (positions: readonly Position[], base: number) => {
    line: string;
    area: string;
    dots: {
        x: number;
        y: number;
    }[];
};
/** A bar from `base` to `y`, rounded at the end that shows the value. */
export declare const drawBar: (left: number, width: number, base: number, y: number) => string;
/** The index of the time closest to `target`. */
export declare const findNearest: (times: readonly number[], target: number) => number;
export type TimeLabel = {
    time: number;
    left: number;
    align: "left" | "center" | "right";
};
/** Every so many times get a label, evenly spread and never touching. */
export declare const placeTimeLabels: (times: readonly number[], toX: Scale, plotWidth: number, labelWidth: number) => TimeLabel[];
/** Words for a time: short under the axis, complete beside the figures. */
export declare const createTimeFormat: (times: readonly number[]) => (time: number, place: "axis" | "readout") => string;
/** Up to four figures that matter, and never fewer than the whole part. */
export declare const formatChartValue: (value: number) => string;
export {};
