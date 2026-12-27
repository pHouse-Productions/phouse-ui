import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
export type KeyboardStickyFooterProps = SlotProps<"KeyboardStickyFooter"> & {
    children: ReactNode;
    /** Set false when something below already covers the Home Indicator. */
    safeArea?: boolean;
};
/**
 * A chat composer or Save bar at the bottom of a screen. Its surface reaches
 * under the Home Indicator, then sits right on the keyboard when that opens.
 * Place it last in a column that fills the screen, or in a `KeyboardSafeView`.
 */
export declare const KeyboardStickyFooter: ({ children, safeArea, styles: slotStyles, style, }: KeyboardStickyFooterProps) => import("react").JSX.Element;
