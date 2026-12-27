import { type DimensionValue } from "react-native";
import { type SlotProps } from "../theme/slots.js";
export type SkeletonProps = SlotProps<"Skeleton"> & {
    /** The shape of what is on its way. Defaults to `rect`. */
    variant?: "rect" | "text" | "circle" | "card";
    width?: DimensionValue;
    height?: number;
    /** Corner size of `rect` and `text`. */
    radius?: number;
    /** Lines of `text`, also inside a `card`. */
    lines?: number;
    /** Says what loads, such as "Loading jobs". Without it, it is decoration. */
    "aria-label"?: string;
    testID?: string;
};
/** Holds the place of content that is still loading. */
export declare const Skeleton: ({ variant, width, height, radius, lines, "aria-label": ariaLabel, testID, styles: slotStyles, style, }: SkeletonProps) => import("react").JSX.Element;
