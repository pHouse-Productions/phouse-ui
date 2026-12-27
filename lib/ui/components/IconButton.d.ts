import type { Ref } from "react";
import { type ViewInstance } from "react-native";
import { type SlotProps } from "../theme/slots.js";
import { type ControlSize } from "../tokens/scales.js";
import { type ButtonVariant } from "./buttonColors.js";
import type { IconComponent } from "./icon.js";
export type IconButtonProps = SlotProps<"IconButton"> & {
    icon: IconComponent;
    /** Required because an icon alone has no accessible name. */
    "aria-label": string;
    onPress?: () => void;
    /**
     * Makes it a real link on the web. A plain click still runs `onPress` when there is
     * one. iOS and Android need `onPress`.
     */
    href?: string;
    variant?: ButtonVariant;
    size?: ControlSize;
    loading?: boolean;
    /** For a button that opens and closes something, such as a menu. */
    "aria-expanded"?: boolean;
    "aria-controls"?: string;
    /** What the button opens. Web only. */
    "aria-haspopup"?: "menu" | "dialog" | "listbox";
    disabled?: boolean;
    testID?: string;
    ref?: Ref<ViewInstance>;
};
export declare const IconButton: ({ icon, "aria-label": ariaLabel, onPress, href, "aria-expanded": ariaExpanded, "aria-controls": ariaControls, "aria-haspopup": ariaHasPopup, variant, size, loading, disabled, testID, styles: slotStyles, style, ref, }: IconButtonProps) => import("react").JSX.Element;
