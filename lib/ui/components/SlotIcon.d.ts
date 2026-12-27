import { type StyleProp } from "react-native";
import type { IconStyle } from "../tokens/componentSlots.js";
import type { IconComponent } from "./icon.js";
/** An icon in a frame that takes slot styles, where `color` sets the icon. */
export declare const SlotIcon: ({ icon: Icon, size, color, strokeWidth, style, }: {
    icon: IconComponent;
    size: number;
    /** Used unless the style names one. */
    color: string;
    strokeWidth?: number;
    style: StyleProp<IconStyle>;
}) => import("react").JSX.Element;
