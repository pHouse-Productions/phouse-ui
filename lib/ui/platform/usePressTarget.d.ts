import { type Ref, type RefCallback } from "react";
import type { GestureResponderEvent, PressableProps, ViewInstance } from "react-native";
/** Gets the event of the press. Code that presses by itself may have none. */
export type PressHandler = (event?: GestureResponderEvent) => void;
type PressTarget = {
    /** The button is off, yet a phone still sends it the touch. */
    holdsTouch: boolean;
    targetProps: Pick<PressableProps, "disabled" | "aria-disabled"> & {
        ref: RefCallback<ViewInstance>;
    };
    /** Runs `press` unless the button is off. */
    handlePress: (press: PressHandler | undefined) => (event: GestureResponderEvent) => void;
};
/**
 * What `Button` and `IconButton` share besides their looks: a tooltip, and presses
 * that stay with the button.
 *
 * A button that is off takes no presses, so they would reach the row behind it. With
 * `stopPropagation` the browser's click ends here, and a phone's touch does too.
 */
export declare const usePressTarget: ({ ref, title, stopPropagation, inactive, }: {
    ref: Ref<ViewInstance> | undefined;
    title: string | undefined;
    stopPropagation: boolean;
    /** Disabled or loading. */
    inactive: boolean;
}) => PressTarget;
export {};
