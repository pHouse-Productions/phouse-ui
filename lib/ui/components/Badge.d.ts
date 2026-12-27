import { type SlotProps } from "../theme/slots.js";
import { type StatusTone } from "../tokens/theme.js";
export type BadgeProps = SlotProps<"Badge"> & {
    children: string;
    tone?: StatusTone;
    /**
     * Adds a solid status dot before the words. Off by default, unless the theme's
     * `dot` slot sets `display: "flex"`.
     */
    dot?: boolean;
    size?: "sm" | "md";
};
export declare const Badge: ({ children, tone, dot, size, styles: slotStyles, style, }: BadgeProps) => import("react").JSX.Element;
