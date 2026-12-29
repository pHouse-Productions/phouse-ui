"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { useSlots } from "../theme/slots.js";
import { useTheme } from "../theme/ThemeProvider.js";
import { getToneColors } from "../tokens/theme.js";
import { createScale, drawLine, formatChartValue, getExtent, isNumber, } from "./chartModel.js";
// Keeps the stroke and a lone dot inside the box.
const inset = 3;
const describe = (values) => {
    const known = values.filter(isNumber);
    const extent = getExtent(known);
    const [first, last] = [known[0], known.at(-1)];
    if (!extent || first === undefined || last === undefined)
        return "No data";
    const [from, to, low, high] = [first, last, extent.low, extent.high].map(formatChartValue);
    return `Trend from ${from} to ${to}, lowest ${low}, highest ${high}`;
};
/** A small line that shows a direction, for a table cell or beside a figure. */
export const Sparkline = ({ values, tone = "accent", color, area = false, width = 96, height = 28, min, max, "aria-label": ariaLabel, testID, styles: slotStyles, style, }) => {
    const { colors } = useTheme();
    const slot = useSlots("Sparkline", slotStyles);
    const [measured, setMeasured] = useState(0);
    const boxWidth = width === "fill" ? measured : width;
    const ink = color ?? getToneColors(colors, tone).solid;
    const extent = getExtent(values);
    const range = extent && getExtent([extent.low, extent.high, min, max]);
    const toX = createScale([0, values.length - 1], [inset, boxWidth - inset]);
    const toY = createScale([range?.low ?? 0, range?.high ?? 0], [height - inset, inset]);
    const { line, area: fill, dots, } = drawLine(values.map((value, index) => ({
        x: toX(index),
        y: isNumber(value) ? toY(value) : null,
    })), height);
    return (_jsx(View, { accessible: true, role: "img", "aria-label": ariaLabel ?? describe(values), onLayout: width === "fill"
            ? ({ nativeEvent }) => setMeasured(nativeEvent.layout.width)
            : undefined, testID: testID, style: slot("root", width === "fill" ? { alignSelf: "stretch", height } : { height, width }, style), children: boxWidth > 0 && (_jsxs(Svg, { width: boxWidth, height: height, children: [!extent && (_jsx(Line, { x1: inset, x2: boxWidth - inset, y1: height / 2, y2: height / 2, stroke: colors.border, strokeWidth: 1 })), area && fill !== "" && (_jsx(Path, { d: fill, fill: ink, fillOpacity: 0.12 })), line !== "" && (_jsx(Path, { d: line, fill: "none", stroke: ink, strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" })), dots.map(({ x, y }) => (_jsx(Circle, { cx: x, cy: y, r: 2, fill: ink }, x)))] })) }));
};
