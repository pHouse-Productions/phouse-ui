import { type SlotProps } from "../theme/slots.js";
import type { StatusTone } from "../tokens/theme.js";
import { type LinkTarget } from "./linkProps.js";
/** With `onPress` or `href` the whole figure is a button or a link. */
export type StatItem = LinkTarget & {
    label: string;
    value: string | number;
    tone?: StatusTone;
    hint?: string;
    testID?: string;
};
export type StatStripProps = SlotProps<"StatStrip"> & {
    items: readonly StatItem[];
    variant?: "surface" | "subtle" | "flat";
    "aria-label"?: string;
    testID?: string;
};
/** Compact responsive figure strip split by hairlines instead of separate cards. */
export declare const StatStrip: ({ items, variant, "aria-label": ariaLabel, testID, styles: slotStyles, style, }: StatStripProps) => import("react").JSX.Element | null;
