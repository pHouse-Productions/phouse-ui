import { type SlotProps } from "../theme/slots.js";
import { type ControlSize } from "../tokens/scales.js";
import { type MenuAction } from "./actionModel.js";
import type { ButtonVariant } from "./buttonColors.js";
import type { IconComponent } from "./icon.js";
export type ActionMenuProps = SlotProps<"ActionMenu"> & {
    actions: readonly MenuAction[];
    /** Names the menu and its button. Defaults to "More actions". */
    "aria-label"?: string;
    /** Text on the button. Without it the button is an icon. */
    label?: string;
    icon?: IconComponent;
    variant?: ButtonVariant;
    size?: ControlSize;
    disabled?: boolean;
    testID?: string;
};
/**
 * A button with a list of actions. The list is a popover on wide screens and a
 * bottom sheet on phones. Destructive actions always come last.
 */
export declare const ActionMenu: ({ actions, "aria-label": ariaLabel, label, icon, variant, size, disabled, testID, styles: slotStyles, style, }: ActionMenuProps) => import("react").JSX.Element | null;
