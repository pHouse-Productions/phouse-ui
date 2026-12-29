"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useRef, useState } from "react";
import { View, } from "react-native";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { useDomEvent } from "../platform/useDomEvent.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { toElement, webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getToneColors } from "../tokens/theme.js";
import { createScale, createTimeFormat, drawBar, drawLine, findNearest, formatChartValue, getExtent, getValueTicks, placeTimeLabels, readPoints, } from "./chartModel.js";
import { Skeleton } from "./Skeleton.js";
import { Text } from "./Text.js";
const defaultTones = [
    "accent",
    "neutral",
    "warning",
    "success",
    "danger",
];
/** Some themes have tones that look alike, so lines also differ in dashes. */
const dashes = [undefined, "6 4", "2 4", "10 3 2 3", "14 5"];
const maxBarWidth = 24;
const barGap = 2;
/**
 * Lines or bars over time. Point at the plot, drag over it, or use the arrow keys to
 * read the figures of one time. They show above the plot, where no finger covers them.
 */
export const TimeSeriesChart = ({ "aria-label": ariaLabel, series, variant = "line", area = false, height = 200, min, max, formatValue = formatChartValue, formatTime, loading = false, empty = "No data for this period", testID = "time-series-chart", styles: slotStyles, style, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const slot = useSlots("TimeSeriesChart", slotStyles);
    const [width, setWidth] = useState(0);
    const drawn = series.map(({ id, label, points, tone, color }, index) => ({
        id,
        label,
        color: color ??
            getToneColors(colors, tone ?? defaultTones[index % defaultTones.length] ?? "accent").solid,
        dash: variant === "line" ? dashes[index % dashes.length] : undefined,
        points: readPoints(points),
    }));
    const extent = getExtent(drawn.flatMap(({ points }) => points.map(({ value }) => value)));
    return (_jsx(View, { "aria-busy": loading, testID: testID, onLayout: ({ nativeEvent }) => setWidth(nativeEvent.layout.width), style: slot("root", [styles.root, loading && extent && styles.refreshing], style), children: extent ? (_jsx(Figure, { label: ariaLabel, series: drawn, ticks: getValueTicks(Math.min(extent.low, min ?? Infinity, variant === "bar" ? 0 : Infinity), Math.max(extent.high, max ?? -Infinity, variant === "bar" ? 0 : -Infinity)), variant: variant, area: area, width: width, height: height, formatValue: formatValue, formatTime: formatTime, slot: slot, testID: testID })) : loading ? (_jsx(Skeleton, { height: height, "aria-label": `Loading ${ariaLabel}` })) : (_jsx(View, { role: "group", "aria-label": ariaLabel, style: slot("empty", [styles.empty, { height }]), children: typeof empty === "string" ? (_jsx(Text, { variant: "label", tone: "muted", align: "center", children: empty })) : (empty) })) }));
};
/** The figures of one time, and the plot that picks the time. */
const Figure = ({ label, series, ticks, variant, area, width, height, formatValue, formatTime, slot, testID, }) => {
    const { spacing, typeScale } = useTheme();
    const styles = useStyles();
    // Kept as a time, so it stays put when newer points arrive.
    const [activeTime, setActiveTime] = useState(null);
    const times = [
        ...new Set(series.flatMap(({ points }) => points.map(({ time }) => time))),
    ].sort((a, b) => a - b);
    const activeIndex = activeTime === null ? -1 : times.indexOf(activeTime);
    const shownIndex = activeIndex < 0 ? times.length - 1 : activeIndex;
    const shownTime = times[shownIndex] ?? 0;
    const toWords = formatTime ?? createTimeFormat(times);
    const { fontSize, lineHeight } = typeScale.caption;
    /** Close enough to line up without measuring every word. */
    const getTextWidth = (words) => Math.ceil(Math.max(...words.map(({ length }) => length)) * fontSize * 0.62);
    const tickWords = ticks.map(formatValue);
    const plotLeft = getTextWidth(tickWords) + spacing.sm;
    const plotWidth = Math.max(0, width - plotLeft);
    // Half a line on top keeps the highest figure inside the box.
    const plotTop = lineHeight / 2;
    const plotHeight = Math.max(0, height - plotTop - lineHeight - spacing.xs);
    const first = times[0] ?? 0;
    const last = times.at(-1) ?? 0;
    /** The time one bar stands for. */
    const bucket = times.reduce((gap, time, index) => index === 0 ? gap : Math.min(gap, time - (times[index - 1] ?? 0)), Infinity);
    const margin = variant === "bar" && bucket < Infinity ? bucket / 2 : 0;
    const domain = [first - margin, last + margin];
    const toX = createScale(domain, [0, plotWidth]);
    const toTimeAt = createScale([0, plotWidth], domain);
    const toY = createScale([ticks[0] ?? 0, ticks.at(-1) ?? 0], [plotHeight, 0]);
    const slotWidth = bucket < Infinity ? toX(first + bucket) - toX(first) : plotWidth;
    const timeWidth = getTextWidth([toWords(first, "axis"), toWords(last, "axis")]) + spacing.sm;
    const timeLabels = placeTimeLabels(times, toX, plotWidth, timeWidth);
    const values = series.map(({ points }) => points.findLast(({ time }) => time === shownTime)?.value ?? null);
    const valueWords = values.map((value) => value === null ? "No data" : formatValue(value));
    const summary = [
        toWords(shownTime, "readout"),
        ...series.map(({ label: name }, index) => `${name} ${valueWords[index]}`),
    ].join(", ");
    return (_jsxs(_Fragment, { children: [_jsxs(View, { style: slot("header", styles.header), testID: `${testID}-readout`, children: [_jsx(View, { style: styles.legend, children: series.map(({ id, label: name, color, dash }, index) => (_jsxs(View, { style: styles.legendItem, children: [_jsx(Svg, { width: 16, height: 10, children: variant === "bar" ? (_jsx(Rect, { x: 3, width: 10, height: 10, rx: 2, fill: color })) : (_jsx(Line, { x1: 0, x2: 16, y1: 5, y2: 5, stroke: color, strokeWidth: 2, strokeDasharray: dash })) }), _jsx(Text, { variant: "caption", tone: "muted", numberOfLines: 1, style: slot("seriesLabel", styles.seriesLabel), children: name }), _jsx(Text, { variant: "label", tone: values[index] === null ? "subtle" : "default", tabular: true, style: slot("seriesValue"), children: valueWords[index] })] }, id))) }), _jsx(Text, { variant: "caption", tone: "muted", tabular: true, style: slot("time"), children: toWords(shownTime, "readout") })] }), _jsxs(View, { style: { height }, children: [ticks.map((tick, index) => (_jsx(Text, { "aria-hidden": true, variant: "caption", tone: "subtle", tabular: true, align: "right", numberOfLines: 1, style: slot("axisLabel", [
                            styles.axisLabel,
                            { top: toY(tick), width: plotLeft - spacing.sm },
                        ]), children: tickWords[index] }, tick))), plotWidth > 0 && (_jsx(Plot, { label: label, summary: summary, index: shownIndex, count: times.length, onPick: (index) => setActiveTime(times[index] ?? null), onPoint: (x) => setActiveTime(times[findNearest(times, toTimeAt(x))] ?? null), onLeave: () => setActiveTime(null), slot: slot, testID: `${testID}-plot`, style: {
                            height: plotHeight,
                            left: plotLeft,
                            top: plotTop,
                            width: plotWidth,
                        }, children: _jsx(Marks, { series: series, ticks: ticks, variant: variant, area: area, width: plotWidth, height: plotHeight, slotWidth: slotWidth, toX: toX, toY: toY, active: activeIndex < 0 ? null : { x: toX(shownTime), values } }) })), plotWidth > 0 &&
                        timeLabels.map(({ time, left, align }) => (_jsx(Text, { "aria-hidden": true, variant: "caption", tone: "subtle", tabular: true, align: align, numberOfLines: 1, style: slot("axisLabel", [
                                styles.axisLabel,
                                {
                                    left: plotLeft + left,
                                    top: height - lineHeight,
                                    width: timeWidth,
                                },
                            ]), children: toWords(time, "axis") }, time)))] })] }));
};
/** Turns a pointer, a finger, arrow keys or a screen reader's swipe into a time. */
const Plot = ({ label, summary, index, count, onPick, onPoint, onLeave, slot, style, testID, children, }) => {
    const styles = useStyles();
    const ref = useRef(null);
    const { focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const step = (by) => onPick(Math.max(0, Math.min(count - 1, index + by)));
    useDomEvent(ref, "pointermove", ({ clientX }) => {
        const box = toElement(ref.current)?.getBoundingClientRect();
        if (box)
            onPoint(clientX - box.left);
    });
    // A lifted finger leaves too, and its figures should stay to be read.
    useDomEvent(ref, "pointerleave", ({ pointerType }) => {
        if (pointerType !== "touch")
            onLeave();
    });
    const onTouch = ({ nativeEvent }) => onPoint(nativeEvent.locationX);
    return (_jsx(View, { ref: ref, ...webProps({
            onKeyDown: (event) => {
                const moves = {
                    ArrowLeft: () => step(-1),
                    ArrowDown: () => step(-1),
                    ArrowRight: () => step(1),
                    ArrowUp: () => step(1),
                    Home: () => onPick(0),
                    End: () => onPick(count - 1),
                };
                const move = moves[event.key];
                if (!move)
                    return;
                event.preventDefault();
                move();
            },
        }), accessible: true, tabIndex: 0, role: "slider", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": count - 1, "aria-valuenow": index, "aria-valuetext": summary, accessibilityActions: [{ name: "increment" }, { name: "decrement" }], onAccessibilityAction: ({ nativeEvent }) => step(nativeEvent.actionName === "increment" ? 1 : -1), onFocus: interactionProps.onFocus, onBlur: interactionProps.onBlur, onStartShouldSetResponder: () => true, onResponderGrant: onTouch, onResponderMove: onTouch, testID: testID, style: slot("plot", [styles.plot, focusRing], style), children: children }));
};
const Marks = ({ series, ticks, variant, area, width, height, slotWidth, toX, toY, active, }) => {
    const { colors } = useTheme();
    const isBar = variant === "bar";
    const base = isBar ? toY(0) : height;
    const barWidth = Math.max(1, Math.min(maxBarWidth, (slotWidth * 0.75) / series.length - barGap));
    const groupWidth = series.length * (barWidth + barGap) - barGap;
    return (_jsxs(Svg, { width: width, height: height, style: { overflow: "visible" }, children: [isBar && active && (_jsx(Rect, { x: active.x - slotWidth / 2, width: slotWidth, height: height, fill: colors.surfaceHover })), ticks.map((tick) => (_jsx(Line, { x1: 0, x2: width, y1: toY(tick), y2: toY(tick), stroke: isBar && tick === 0 ? colors.borderStrong : colors.border, strokeWidth: 1 }, tick))), !isBar && active && (_jsx(Line, { x1: active.x, x2: active.x, y1: 0, y2: height, stroke: colors.borderStrong, strokeWidth: 1 })), series.map(({ id, color, dash, points }, index) => {
                if (isBar)
                    return (_jsx(Path, { fill: color, d: points
                            .map(({ time, value }) => value === null
                            ? ""
                            : drawBar(toX(time) -
                                groupWidth / 2 +
                                index * (barWidth + barGap), barWidth, base, toY(value)))
                            .join("") }, id));
                const drawing = drawLine(points.map(({ time, value }) => ({
                    x: toX(time),
                    y: value === null ? null : toY(value),
                })), base);
                return [
                    area && drawing.area !== "" && (_jsx(Path, { d: drawing.area, fill: color, fillOpacity: 0.1 }, `${id}-area`)),
                    drawing.line !== "" && (_jsx(Path, { d: drawing.line, fill: "none", stroke: color, strokeWidth: 2, strokeDasharray: dash, strokeLinecap: dash ? "butt" : "round", strokeLinejoin: "round" }, id)),
                    ...drawing.dots.map(({ x, y }) => (_jsx(Circle, { cx: x, cy: y, r: 2.5, fill: color }, `${id}-${x}`))),
                ];
            }), !isBar &&
                active?.values.map((value, index) => value !== null && (_jsx(Circle, { cx: active.x, cy: toY(value), r: 5, fill: series[index]?.color, stroke: colors.surface, strokeWidth: 2 }, series[index]?.id)))] }));
};
const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
    root: { alignSelf: "stretch", gap: spacing.md },
    refreshing: { opacity: 0.5 },
    header: {
        alignItems: "baseline",
        columnGap: spacing.lg,
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        rowGap: spacing.xs,
    },
    legend: {
        columnGap: spacing.lg,
        flexDirection: "row",
        flexShrink: 1,
        flexWrap: "wrap",
        rowGap: spacing.xs,
    },
    legendItem: { alignItems: "center", flexDirection: "row", gap: 6 },
    seriesLabel: { flexShrink: 1 },
    axisLabel: { position: "absolute" },
    // The marks inside must not become the target, or positions count from them.
    plot: {
        borderRadius: radii.sm,
        pointerEvents: "box-only",
        position: "absolute",
    },
    empty: {
        alignItems: "center",
        borderColor: colors.border,
        borderRadius: radii.md,
        borderStyle: "dashed",
        borderWidth: borders.width,
        justifyContent: "center",
        padding: spacing.lg,
    },
}));
