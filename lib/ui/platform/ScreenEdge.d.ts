import { type ReactNode } from "react";
/**
 * Lets something deep in a scrolling page stay at the edge of the screen it
 * belongs to. It leaves together with that screen, which an overlay does not.
 */
export declare const ScreenEdgeProvider: ({ children, }: {
    children: (host: ReactNode) => ReactNode;
}) => import("react").JSX.Element;
/**
 * Floats something over the bottom edge of the nearest `KeyboardSafeView`, or of
 * the app without one. Both keep it above the Home Indicator.
 */
export declare const PinToBottom: ({ children }: {
    children: ReactNode;
}) => import("react").JSX.Element;
/** Between a floating bar and the edge under it. */
export declare const edgeGap = 12;
