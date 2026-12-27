import { Animated, type LayoutRectangle } from "react-native";
/**
 * Slides a mark to the selected item. It is placed at once on first layout and
 * when only the sizes change, such as in a window that gets narrower.
 */
export declare const useSlidingIndicator: <Value extends string>(values: readonly Value[], value: Value) => {
    /** Null until the selected item reports its place. */
    frame: {
        left: Animated.Value | Animated.Interpolation<number>;
        width: Animated.Value;
    } | undefined;
    top: number | undefined;
    height: number | undefined;
    onItemLayout: (item: Value, layout: LayoutRectangle) => void;
};
