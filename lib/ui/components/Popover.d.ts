import { type SlotProps } from "../theme/slots.js";
import { type PopoverPanelProps } from "./PopoverPanel.js";
export type PopoverProps = SlotProps<"Popover"> & Omit<PopoverPanelProps, "name" | "slot"> & {
    /** Names the panel for screen readers. */
    "aria-label": string;
};
/**
 * A small panel beside the control that opened it. Focus moves in and comes back, and
 * Escape or a press outside closes it. It has no padding, and does not scroll by
 * itself.
 */
export declare const Popover: ({ "aria-label": name, styles, style, ...props }: PopoverProps) => import("react").JSX.Element;
