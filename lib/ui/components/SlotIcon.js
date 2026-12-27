"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { View } from "react-native";
import { splitIconStyle } from "../theme/slots.js";
/** An icon in a frame that takes slot styles, where `color` sets the icon. */
export const SlotIcon = ({ icon: Icon, size, color, strokeWidth = 2, style, }) => {
    const { frame, color: ink } = splitIconStyle(style, color);
    return (_jsx(View, { style: frame, children: _jsx(Icon, { size: size, color: ink, strokeWidth: strokeWidth }) }));
};
