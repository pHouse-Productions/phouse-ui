import { type ReactNode } from "react";
import { type StyleProp, type ViewInstance, type ViewStyle } from "react-native";
type PopoverProps = {
    visible: boolean;
    onClose: () => void;
    name: string;
    anchor: {
        readonly current: ViewInstance | null;
    };
    /** Adds the owner's slot styles to the panel. */
    slot: (base: ViewStyle) => StyleProp<ViewStyle>;
    testID?: string;
    /** Room the content needs. It scrolls or shrinks when the window has less. */
    size?: {
        minWidth?: number;
        maxHeight?: number;
    };
    /** Lines the panel up with this edge of the anchor. */
    align?: "start" | "end";
    /** Measures the anchor again when it changes, for one that can grow. */
    measureKey?: string | number;
    children: ReactNode;
};
/** A panel under its anchor, or over it when there is more room above. */
export declare const Popover: (props: PopoverProps) => import("react").JSX.Element;
export {};
