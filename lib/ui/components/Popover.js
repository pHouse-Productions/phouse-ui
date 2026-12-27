"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useSlots } from "../theme/slots.js";
import { PopoverPanel } from "./PopoverPanel.js";
/**
 * A small panel beside the control that opened it. Focus moves in and comes back, and
 * Escape or a press outside closes it. It has no padding, and does not scroll by
 * itself.
 */
export const Popover = ({ "aria-label": name, styles, style, ...props }) => {
    const slot = useSlots("Popover", styles);
    return (_jsx(PopoverPanel, { ...props, name: name, slot: (base) => slot("root", base, style) }));
};
