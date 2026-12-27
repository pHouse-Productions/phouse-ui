"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import { Animated } from "react-native";
import { useToggleValue } from "../platform/useMotion.js";
import { SlotIcon } from "./SlotIcon.js";
/** An arrow that turns when what it belongs to opens. */
export const Chevron = ({ open, turn = 180, icon = ChevronDown, ...props }) => {
    const value = useToggleValue(open, { duration: "normal" });
    const rotate = value.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", `${turn}deg`],
    });
    return (_jsx(Animated.View, { style: { transform: [{ rotate }] }, children: _jsx(SlotIcon, { ...props, icon: icon }) }));
};
