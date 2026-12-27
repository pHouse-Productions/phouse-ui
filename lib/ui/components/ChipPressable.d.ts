import type { ReactNode, Ref } from "react";
import { type PressableProps, type StyleProp, type ViewInstance, type ViewStyle } from "react-native";
/**
 * A small shape with a full-size press area. A finger gets 44px, while the shape
 * inside stays a slim chip.
 */
export declare const ChipPressable: ({ children, style, pressStyle, ref, ...props }: Omit<PressableProps, "children" | "style"> & {
    children: ReactNode;
    /** Draws the chip. */
    style: StyleProp<ViewStyle>;
    /** Places the press area. */
    pressStyle?: StyleProp<ViewStyle>;
    ref?: Ref<ViewInstance>;
}) => import("react").JSX.Element;
/** Takes back the room that press areas add above and below a line of chips. */
export declare const useChipRowInset: () => ViewStyle;
