import { type Ref } from "react";
import { type ViewInstance } from "react-native";
import { type PressHandler } from "../platform/usePressTarget.js";
import { type SlotProps } from "../theme/slots.js";
import { type ControlSize } from "../tokens/scales.js";
import { type ButtonTone, type ButtonVariant } from "./buttonColors.js";
import type { IconComponent } from "./icon.js";
export type ButtonProps = SlotProps<"Button"> & {
    children: string;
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
    leftIcon?: IconComponent;
    rightIcon?: IconComponent;
    loading?: boolean;
    disabled?: boolean;
    fullWidth?: boolean;
    /** Overrides the visible label when it lacks context, such as "Edit". */
    "aria-label"?: string;
    /** The `id` of text that explains the button. Web only. */
    "aria-describedby"?: string;
    /** For a button that opens and closes something. `useDisclosure` sets these. */
    "aria-expanded"?: boolean;
    "aria-controls"?: string;
    /** What the button opens. Web only. */
    "aria-haspopup"?: "menu" | "dialog" | "listbox";
    /** For a button that stays on or off. It looks held down while on. */
    pressed?: boolean;
    /** The same for screen readers only, when you draw the state yourself. */
    "aria-pressed"?: boolean;
    testID?: string;
    ref?: Ref<ViewInstance>;
};
/** Lets stacked action rows stretch their buttons without a prop on each. */
export declare const FillButtonsContext: import("react").Context<boolean>;
export declare const Button: ({ children, onPress, stopPropagation, title, href, variant, tone, size, leftIcon, rightIcon, loading, disabled, fullWidth, "aria-label": ariaLabel, "aria-describedby": ariaDescribedBy, "aria-expanded": ariaExpanded, "aria-controls": ariaControls, "aria-haspopup": ariaHasPopup, pressed: isOn, "aria-pressed": ariaPressed, styles: slotStyles, style, testID, ref, }: ButtonProps) => import("react").JSX.Element;
