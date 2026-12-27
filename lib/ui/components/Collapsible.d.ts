import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
export type CollapsibleProps = SlotProps<"Collapsible"> & {
    open: boolean;
    /**
     * Content that goes away in the same moment, such as an error that is fixed,
     * stays on screen until it is closed.
     */
    children: ReactNode;
    /**
     * The `gap` of the parent. The space beside closed content closes with it, so
     * nothing jumps at the end.
     */
    gap?: number;
    /** Moves the content down a little as it opens. */
    slide?: boolean;
    /** Opens with a movement when it is open from the first render. */
    animateOnMount?: boolean;
    /** Removes the content once it is closed. Its own state is lost then. */
    unmountOnCollapse?: boolean;
    /** Runs when it is fully open or fully closed. */
    onSettled?: (open: boolean) => void;
    id?: string;
    testID?: string;
};
/**
 * Opens and closes content of any height. Once open it has no fixed height, so
 * content that grows is never cut off.
 */
export declare const Collapsible: ({ open, children, gap, slide, animateOnMount, unmountOnCollapse, onSettled, id, testID, styles: slotStyles, style, }: CollapsibleProps) => import("react").JSX.Element | null;
