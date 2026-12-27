"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { Pressable, View, } from "react-native";
import { useResponsive } from "../platform/useResponsive.js";
import { noOutline } from "../platform/web.js";
import { useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getChipHeight } from "../tokens/scales.js";
/**
 * A small shape with a full-size press area. A finger gets 44px, while the shape
 * inside stays a slim chip.
 */
export const ChipPressable = ({ children, style, pressStyle, ref, ...props }) => {
    const { density } = useTheme();
    const { touch } = useResponsive();
    return (_jsx(Pressable, { ...props, ref: ref, style: [
            noOutline,
            centered,
            touch && { minHeight: getDensityScale(density).row.touch },
            pressStyle,
        ], children: _jsx(View, { style: style, children: children }) }));
};
/** Takes back the room that press areas add above and below a line of chips. */
export const useChipRowInset = () => {
    const { density } = useTheme();
    const { touch } = useResponsive();
    if (!touch)
        return {};
    const extra = getDensityScale(density).row.touch - getChipHeight(touch, density);
    return { marginVertical: -extra / 2 };
};
const centered = { justifyContent: "center" };
