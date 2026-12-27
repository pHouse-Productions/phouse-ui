import { type ReactNode } from "react";
import { type ScrollViewProps } from "react-native";
import { type SlotProps } from "../theme/slots.js";
export type KeyboardSafeViewProps = SlotProps<"KeyboardSafeView"> & {
    children: ReactNode;
    /** Actions that stay above the keyboard, in a `KeyboardStickyFooter`. */
    footer?: ReactNode;
    /** Set false when the content brings its own scrolling list. */
    scrollable?: boolean;
    /** Extra props for the scroll view. */
    scrollProps?: Omit<ScrollViewProps, "children" | "style" | "contentContainerStyle">;
    /**
     * Adds pull to refresh on phones. The spinner stays until the promise settles.
     * Browsers have no such gesture, so give them a button as well.
     */
    onRefresh?: () => void | Promise<void>;
    /** Set false when a tab bar below already covers the Home Indicator. */
    safeArea?: boolean;
    /**
     * Set true in a React Native `Modal`. It is a screen of its own, so a
     * `KeyboardSafeView` around the modal does not help it.
     */
    isScreen?: boolean;
};
/**
 * A screen body that shrinks to stay above the phone keyboard. The bottom safe
 * area goes to zero while the keyboard is up. Inside a `Dialog`, `Drawer` or
 * `BottomSheet` it only lays out its content, because those already move.
 */
export declare const KeyboardSafeView: ({ children, footer, scrollable, scrollProps, onRefresh, safeArea, isScreen, styles: slotStyles, style, }: KeyboardSafeViewProps) => import("react").JSX.Element;
