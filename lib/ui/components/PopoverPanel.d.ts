import { type ReactNode } from "react";
import { type StyleProp, type ViewInstance, type ViewStyle } from "react-native";
export type PopoverPanelProps = {
    visible: boolean;
    onClose: () => void;
    name: string;
    /** A ref to the control that opens it. */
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
/**
 * A panel under its anchor, or over it when there is more room above. `Popover` is the
 * public one.
 */
export declare const PopoverPanel: (props: PopoverPanelProps) => import("react").JSX.Element;
