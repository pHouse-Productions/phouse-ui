"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import Check from "lucide-react-native/icons/check";
import Minus from "lucide-react-native/icons/minus";
import { useState } from "react";
import { useTheme } from "../theme/ThemeProvider.js";
import { Presence } from "./Presence.js";
import { SlotIcon } from "./SlotIcon.js";
const popFrom = { opacity: 0, scale: 0.4 };
/** The tick in a box, or a dash for "some of them". It pops in and out. */
export const CheckMark = ({ checked, color, size = 14, style, }) => {
    const { colors } = useTheme();
    // Keeps its shape while it leaves.
    const [shape, setShape] = useState(checked);
    if (checked !== false && checked !== shape)
        setShape(checked);
    return (_jsx(Presence, { visible: checked !== false, animateOnMount: false, from: popFrom, spring: true, children: _jsx(SlotIcon, { icon: shape === "mixed" ? Minus : Check, size: size, color: color ?? colors.accent, strokeWidth: 3, style: style }) }));
};
