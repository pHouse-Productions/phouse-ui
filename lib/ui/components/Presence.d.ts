import { type ReactNode } from "react";
import { Animated, type StyleProp, type ViewProps, type ViewStyle } from "react-native";
import type { ThemeMotion } from "../tokens/motion.js";
/** Where something comes from, and goes back to. */
export type PresenceFrom = {
    opacity?: number;
    scale?: number;
    translateX?: number;
    translateY?: number;
};
export type PresenceProps = Omit<ViewProps, "children" | "style"> & {
    visible: boolean;
    /**
     * Content that goes away in the same moment stays on screen until its exit
     * ends. A function also gets `progress`, from 0 to 1, for a movement of your own.
     */
    children: ReactNode | ((progress: Animated.Value) => ReactNode);
    /** Defaults to a fade: `{ opacity: 0 }`. */
    from?: PresenceFrom;
    /** Set false to start in place when it is visible from the first render. */
    animateOnMount?: boolean;
    /** Enters with the theme's spring. */
    spring?: boolean;
    /** How long it takes to enter. Defaults to `normal`. */
    duration?: keyof ThemeMotion["duration"];
    /** Runs after it left and is gone. */
    onExited?: () => void;
    style?: StyleProp<ViewStyle>;
};
/** Shows and removes something with a movement each way. */
export declare const Presence: ({ visible, children, from, animateOnMount, spring, duration, onExited, style, ...props }: PresenceProps) => import("react").JSX.Element | null;
