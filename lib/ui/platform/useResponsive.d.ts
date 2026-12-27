import { type Breakpoint } from "../tokens/scales.js";
export declare const useResponsive: () => {
    width: number;
    height: number;
    /** Desktop overlays and tables. */
    isWide: boolean;
    /** Persistent sidebar navigation. */
    isDesktop: boolean;
    /** Phones and tablets keep 44px targets. */
    touch: boolean;
};
/** The window's size class, for layouts that change at more than one width. */
export declare const useBreakpoint: () => {
    width: number;
    breakpoint: Breakpoint;
    /** Phones, below 768px. */
    isCompact: boolean;
    /** Room for a sidebar, from 960px. */
    isDesktop: boolean;
};
