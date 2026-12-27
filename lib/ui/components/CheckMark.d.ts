import type { StyleProp } from "react-native";
import type { IconStyle } from "../tokens/componentSlots.js";
export type CheckMarkProps = {
    checked: boolean | "mixed";
    /** Defaults to the theme's accent. */
    color?: string;
    /** Defaults to 14. */
    size?: number;
    style?: StyleProp<IconStyle>;
};
/** The tick in a box, or a dash for "some of them". It pops in and out. */
export declare const CheckMark: ({ checked, color, size, style, }: CheckMarkProps) => import("react").JSX.Element;
