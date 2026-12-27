import { Animated } from "react-native";
import { type MoveOptions } from "./useMotion.js";
export type PresenceOptions = Pick<MoveOptions, "spring" | "native"> & {
    /** Set false to start in place when it is there from the first render. */
    appear?: boolean;
    enter?: MoveOptions["duration"];
    exit?: MoveOptions["duration"];
    /** One curve both ways. By default it slows down to enter and speeds up to exit. */
    easing?: MoveOptions["easing"];
};
/**
 * Keeps something mounted until its exit ends. `progress` runs from 0, gone, to
 * 1, in place, and turns around when `visible` changes on the way.
 */
export declare const usePresence: (visible: boolean, { appear, enter, exit, easing, spring, native, }?: PresenceOptions) => {
    mounted: boolean;
    progress: Animated.Value;
};
