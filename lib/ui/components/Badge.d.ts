import { type SlotProps } from "../theme/slots.js";
import { type StatusTone } from "../tokens/theme.js";
import type { IconComponent } from "./icon.js";
export type BadgeProps = SlotProps<"Badge"> & {
    children: string;
    tone?: StatusTone;
    /**
     * `pill` (default) has a soft fill. `dot` has only a colored dot and the words, for a
     * status that repeats on every row.
     */
    variant?: "pill" | "dot";
    /** Shown before the words. It takes the place of the dot. */
    icon?: IconComponent;
    /**
     * Adds a solid status dot before the words. Off by default, unless the theme's
     * `dot` slot sets `display: "flex"`.
     */
    dot?: boolean;
    size?: "sm" | "md";
};
export declare const Badge: ({ children, tone, variant, icon, dot, size, styles: slotStyles, style, }: BadgeProps) => import("react").JSX.Element;
