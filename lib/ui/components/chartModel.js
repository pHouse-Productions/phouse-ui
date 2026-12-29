"use client";
import { parseDateOnly } from "../utils/dateOnly.js";
const toTime = (time) => {
    const day = typeof time === "string" ? parseDateOnly(time) : null;
    return day
        ? new Date(day.year, day.month - 1, day.day).getTime()
        : new Date(time).getTime();
};
export const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
/** Lowest and highest, or null when nothing is a number. */
export const getExtent = (values) => values.reduce((extent, value) => !isNumber(value)
    ? extent
    : {
        low: Math.min(extent?.low ?? value, value),
        high: Math.max(extent?.high ?? value, value),
    }, null);
/** Points in order of time. A point without a real time is left out. */
export const readPoints = (points) => points
    .map(({ time, value }) => ({
    time: toTime(time),
    value: isNumber(value) ? value : null,
}))
    .filter(({ time }) => Number.isFinite(time))
    .sort((a, b) => a.time - b.time);
/** Round figures that reach past both ends, about four steps apart. */
export const getValueTicks = (low, high) => {
    if (low === high) {
        const room = Math.abs(low) / 10 || 1;
        return getValueTicks(low === 0 ? 0 : low - room, high + room);
    }
    const rough = (high - low) / 4;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = ([1, 2, 2.5, 5].find((size) => size * power >= rough) ?? 10) * power;
    // A hair of slack, because 0.3 / 0.1 is just under 3.
    const first = Math.floor(low / step + 1e-9);
    const last = Math.ceil(high / step - 1e-9);
    return Array.from({ length: last - first + 1 }, (_, index) => Number(((first + index) * step).toPrecision(12)));
};
/** Maps a range of values to a range of pixels. An empty range lands in the middle. */
export const createScale = (from, to) => (value) => from[0] === from[1]
    ? (to[0] + to[1]) / 2
    : to[0] + ((value - from[0]) / (from[1] - from[0])) * (to[1] - to[0]);
const round = (value) => Math.round(value * 100) / 100;
/**
 * SVG paths for a line, broken at every gap, and for the area down to `base`.
 * A point with a gap on both sides has no line, so it comes back as a dot.
 */
export const drawLine = (positions, base) => {
    const runs = [[]];
    for (const { x, y } of positions)
        if (y === null)
            runs.push([]);
        else
            runs.at(-1)?.push({ x: round(x), y: round(y) });
    const lines = runs.filter((run) => run.length > 1);
    const draw = (run) => `M${run.map(({ x, y }) => `${x} ${y}`).join("L")}`;
    return {
        line: lines.map(draw).join(""),
        area: lines
            .map((run) => `${draw(run)}L${run.at(-1)?.x} ${round(base)}L${run[0]?.x} ${round(base)}Z`)
            .join(""),
        dots: runs.filter((run) => run.length === 1).flat(),
    };
};
/** A bar from `base` to `y`, rounded at the end that shows the value. */
export const drawBar = (left, width, base, y) => {
    const height = Math.abs(y - base);
    if (height === 0)
        return "";
    const corner = Math.min(4, width / 2, height);
    const inner = y < base ? y + corner : y - corner;
    const [l, r, b, t, i] = [left, left + width, base, y, inner].map(round);
    return `M${l} ${b}L${l} ${i}Q${l} ${t} ${round(left + corner)} ${t}L${round(left + width - corner)} ${t}Q${r} ${t} ${r} ${i}L${r} ${b}Z`;
};
/** The index of the time closest to `target`. */
export const findNearest = (times, target) => times.reduce((best, time, index) => Math.abs(time - target) < Math.abs((times[best] ?? Infinity) - target)
    ? index
    : best, 0);
/** Every so many times get a label, evenly spread and never touching. */
export const placeTimeLabels = (times, toX, plotWidth, labelWidth) => {
    // One and a half, because the first label starts at the edge, not centered.
    const stride = Math.max(1, Math.ceil((labelWidth * 1.5 * (times.length - 1)) / plotWidth));
    const labels = [];
    let end = 0;
    for (let index = 0; index < times.length;) {
        const time = times[index] ?? 0;
        const ideal = toX(time) - labelWidth / 2;
        const left = Math.max(0, Math.min(ideal, plotWidth - labelWidth));
        // Uneven times can crowd together. The next one with room gets the label.
        if (left < end) {
            index += 1;
            continue;
        }
        end = left + labelWidth;
        const align = left > ideal ? "left" : left < ideal ? "right" : "center";
        labels.push({ time, left, align });
        index += stride;
    }
    return labels;
};
const minute = 60_000;
const day = 24 * 60 * minute;
/** Words for a time: short under the axis, complete beside the figures. */
export const createTimeFormat = (times) => {
    const span = (times.at(-1) ?? 0) - (times[0] ?? 0);
    const isDaily = times.every((time) => {
        const date = new Date(time);
        return date.getHours() === 0 && date.getMinutes() === 0;
    });
    const clock = {
        hour: "numeric",
        minute: "2-digit",
        ...(span < 10 * minute && { second: "2-digit" }),
    };
    const date = { month: "short", day: "numeric" };
    return (time, place) => {
        const value = new Date(time);
        if (place === "readout")
            return value.toLocaleString(undefined, {
                ...date,
                ...(isDaily ? { year: "numeric" } : clock),
            });
        if (span > 300 * day)
            return value.toLocaleDateString(undefined, {
                month: "short",
                year: "numeric",
            });
        return span <= 1.5 * day && !isDaily
            ? value.toLocaleTimeString(undefined, clock)
            : value.toLocaleDateString(undefined, date);
    };
};
/** Up to four figures that matter, and never fewer than the whole part. */
export const formatChartValue = (value) => Math.abs(value) >= 1000
    ? value.toLocaleString(undefined, { maximumFractionDigits: 1 })
    : Number(value.toPrecision(4)).toLocaleString(undefined, {
        maximumFractionDigits: 6,
    });
