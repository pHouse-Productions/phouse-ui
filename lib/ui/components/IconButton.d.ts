import type { Ref } from "react";
import { type ViewInstance } from "react-native";
import { type PressHandler } from "../platform/usePressTarget.js";
import { type SlotProps } from "../theme/slots.js";
import { type ControlSize } from "../tokens/scales.js";
import { type ButtonTone, type ButtonVariant } from "./buttonColors.js";
import type { IconComponent } from "./icon.js";
export type IconButtonProps = SlotProps<"IconButton"> & {
    icon: IconComponent;
    /** Required because an icon alone has no accessible name. */
    "aria-label": string;
    /** Gets the event of the press. */
    onPress?: PressHandler;
    /**
     * Keeps every press here, even while the button is disabled or loading. Set it on a
     * button inside a row or card that opens on press.
     */
    stopPropagation?: boolean;
    /** The browser's tooltip on hover. Phones have none. */
    title?: string;
    /**
     * Makes it a real link on the web. A plain click still runs `onPress` when there is
     * one. iOS and Android need `onPress`.
     */
    href?: string;
    variant?: ButtonVariant;
    /**
     * `danger` makes an `outline`, `ghost` or `secondary` button red without filling it.
     * With `primary` it looks like the `danger` variant.
     */
    tone?: ButtonTone;
    size?: ControlSize;
    loading?: boolean;
    /** For a button that stays on or off. It looks held down while on. */
    pressed?: boolean;
    /** For a button that opens and closes something, such as a menu. */
    "aria-expanded"?: boolean;
    "aria-controls"?: string;
    /** What the button opens. Web only. */
    "aria-haspopup"?: "menu" | "dialog" | "listbox";
    disabled?: boolean;
    testID?: string;
    ref?: Ref<ViewInstance>;
};
export declare const IconButton: ({ icon, "aria-label": ariaLabel, onPress, stopPropagation, title, href, pressed: isOn, "aria-expanded": ariaExpanded, "aria-controls": ariaControls, "aria-haspopup": ariaHasPopup, variant, tone, size, loading, disabled, testID, styles: slotStyles, style, ref, }: IconButtonProps) => import("react").JSX.Element;
