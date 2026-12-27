import { type Ref } from "react";
import { type ViewInstance } from "react-native";
import { type SlotProps } from "../theme/slots.js";
import { type ControlSize } from "../tokens/scales.js";
import { type ButtonVariant } from "./buttonColors.js";
import type { IconComponent } from "./icon.js";
export type ButtonProps = SlotProps<"Button"> & {
    children: string;
    onPress?: () => void;
    variant?: ButtonVariant;
    size?: ControlSize;
    leftIcon?: IconComponent;
    rightIcon?: IconComponent;
    loading?: boolean;
    disabled?: boolean;
    fullWidth?: boolean;
    /** Overrides the visible label when it lacks context, such as "Edit". */
    "aria-label"?: string;
    /** For a button that opens and closes something. `useDisclosure` sets these. */
    "aria-expanded"?: boolean;
    "aria-controls"?: string;
    /** What the button opens. Web only. */
    "aria-haspopup"?: "menu" | "dialog" | "listbox";
    /** For a button that stays on or off. */
    "aria-pressed"?: boolean;
    testID?: string;
    ref?: Ref<ViewInstance>;
};
/** Lets stacked action rows stretch their buttons without a prop on each. */
export declare const FillButtonsContext: import("react").Context<boolean>;
export declare const Button: ({ children, onPress, variant, size, leftIcon, rightIcon, loading, disabled, fullWidth, "aria-label": ariaLabel, "aria-expanded": ariaExpanded, "aria-controls": ariaControls, "aria-haspopup": ariaHasPopup, "aria-pressed": ariaPressed, styles: slotStyles, style, testID, ref, }: ButtonProps) => import("react").JSX.Element;
