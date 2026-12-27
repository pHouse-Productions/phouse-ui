import { type ReactNode } from "react";
/**
 * Glides to the new height when `step` changes and the content with it. At any
 * other time the content sets its own height.
 */
export declare const HeightTransition: ({ step, shrink, children, }: {
    step: string | number | boolean;
    /** Lets the content give way in a frame with a limited height, to scroll. */
    shrink?: boolean;
    children: ReactNode;
}) => import("react").JSX.Element;
