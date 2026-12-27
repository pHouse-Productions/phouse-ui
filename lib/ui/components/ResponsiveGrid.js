"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { Children, isValidElement, useState } from "react";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive.js";
import { useSlots } from "../theme/slots.js";
import { useTheme } from "../theme/ThemeProvider.js";
import { resolveBreakpoint, } from "../tokens/scales.js";
const sizes = ["sm", "md", "lg", "xl"];
/** A size with no count uses the next smaller one. The smallest is 1. */
export const resolveColumns = (columns, breakpoint) => {
    const size = sizes
        .slice(0, sizes.indexOf(breakpoint) + 1)
        .findLast((name) => columns[name] !== undefined);
    return Math.max(1, Math.floor((size && columns[size]) ?? 1));
};
/** The width a box really has, or the window's until it is measured. */
export const useOwnWidth = () => {
    const { width: windowWidth } = useResponsive();
    const [measured, setMeasured] = useState(null);
    return {
        width: measured ?? windowWidth,
        onLayout: (event) => setMeasured(event.nativeEvent.layout.width),
    };
};
/** Equal columns that follow the available width. */
export const ResponsiveGrid = ({ children, columns = { sm: 1, md: 2, xl: 3 }, gap = "lg", measure = "window", styles: slotStyles, style, }) => {
    const { spacing } = useTheme();
    const slot = useSlots("ResponsiveGrid", slotStyles);
    const { width: windowWidth } = useResponsive();
    const own = useOwnWidth();
    const width = measure === "container" ? own.width : windowWidth;
    const count = resolveColumns(columns, resolveBreakpoint(width));
    const space = spacing[gap];
    return (_jsx(View, { style: slot("root", stretch, style), onLayout: measure === "container" ? own.onLayout : undefined, children: _jsx(View, { style: [row, { marginHorizontal: -space / 2, rowGap: space }], children: Children.toArray(children).map((child, index) => (_jsx(View, { style: slot("cell", {
                    paddingHorizontal: space / 2,
                    width: `${100 / count}%`,
                }), children: child }, isValidElement(child) ? child.key : index))) }) }));
};
const stretch = { alignSelf: "stretch" };
const row = { flexDirection: "row", flexWrap: "wrap" };
