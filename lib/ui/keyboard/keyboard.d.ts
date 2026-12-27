import { type RefObject } from "react";
import { type KeyboardMetrics, type ViewInstance } from "react-native";
/**
 * Scroll behavior for anything that can hold a field. A tap on a button works
 * while the keyboard is up, and a drag pulls the keyboard down with it.
 */
export declare const keyboardScrollProps: {
    readonly keyboardShouldPersistTaps: "handled";
    readonly keyboardDismissMode: "interactive";
};
/** Puts the phone keyboard away. Leaves focus alone in a browser. */
export declare const dismissKeyboard: () => void;
/** How far a box must rise, so its bottom edge sits on top of the keyboard. */
export declare const getKeyboardLift: (boxBottom: number, keyboard: Pick<KeyboardMetrics, "screenY" | "height">) => number;
/** True while the phone keyboard is up. Always false in a browser. */
export declare const useKeyboardVisible: () => boolean;
/**
 * Tracks how much of a box the keyboard covers. The box keeps its bottom edge
 * in place and pads itself, so measuring it again gives the same answer.
 */
export declare const useKeyboardLift: (ref: RefObject<ViewInstance | null>) => {
    isVisible: boolean;
    lift: number;
};
