import { type StyleProp, type ViewStyle } from "react-native";
type Insets = {
    top: number;
    right: number;
    bottom: number;
    left: number;
};
export declare const useInsets: () => Insets;
/**
 * Adds safe areas to whatever padding a style ends up with, so a custom style
 * never puts controls under a notch. Name only the edges the box touches.
 */
export declare const padForInsets: (style: StyleProp<ViewStyle>, insets: Partial<Insets>) => ViewStyle;
export {};
