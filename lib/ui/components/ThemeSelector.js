"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import Monitor from "lucide-react-native/icons/monitor";
import Moon from "lucide-react-native/icons/moon";
import Sun from "lucide-react-native/icons/sun";
import { SegmentedControl, } from "./SegmentedControl.js";
const options = [
    { value: "system", label: "System", icon: Monitor },
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
];
/** Light, dark, or whatever the device uses. */
export const ThemeSelector = ({ "aria-label": ariaLabel = "Appearance", ...props }) => (_jsx(SegmentedControl, { ...props, "aria-label": ariaLabel, options: options }));
