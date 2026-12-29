import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import { type PanelDockProps } from "./overlayParts.js";
export type DialogPanelProps = SlotProps<"Dialog"> & PanelDockProps & {
    visible: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children?: ReactNode;
    /** Actions in reading order: secondary first, primary last. */
    footer?: ReactNode;
    /**
     * `full` covers the whole screen on phones. On wider screens it leaves a margin
     * around it. Its height never follows its content.
     */
    size?: "sm" | "md" | "lg" | "full";
    /**
     * Turn it off when the content scrolls by itself, such as a list under a fixed
     * search field. The body then has no padding, and `scrollRef` and `scrollEnabled`
     * have nothing to act on.
     */
    scrollable?: boolean;
    /** Blocks Escape, backdrop and close-button dismissal while work runs. */
    busy?: boolean;
    /** Closes the phone keyboard on open. Turn it off to keep someone typing. */
    dismissKeyboardOnOpen?: boolean;
    role?: "dialog" | "alertdialog";
    /** Links the panel to its trigger. Pass `useDisclosure().id`. */
    id?: string;
};
/** A dialog that never asks before it closes. `Dialog` adds that. */
export declare const DialogPanel: (props: DialogPanelProps) => import("react").JSX.Element;
