import type { StyleProp } from "react-native";
import type { IconStyle } from "../tokens/componentSlots.js";
/** The tick in a box, or a dash for "some of them". It pops in and out. */
export declare const CheckMark: ({ checked, color, size, style, }: {
    checked: boolean | "mixed";
    color: string;
    size?: number;
    style?: StyleProp<IconStyle>;
}) => import("react").JSX.Element;
