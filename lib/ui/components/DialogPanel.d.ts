import { type ReactNode, type Ref } from "react";
import { type ScrollViewInstance } from "react-native";
import { type SlotProps } from "../theme/slots.js";
export type DialogPanelProps = SlotProps<"Dialog"> & {
    visible: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children?: ReactNode;
    /** Actions in reading order: secondary first, primary last. */
    footer?: ReactNode;
    /** Dismissible notice tray docked cleanly above the footer. */
    noticeTray?: ReactNode;
    /** Swappable non-modal docked composer or bar replacing the footer slot. */
    footerDock?: ReactNode;
    /** Ref forwarded to the dialog body ScrollView. */
    scrollRef?: Ref<ScrollViewInstance>;
    /** Set false while an embedded drawing or signature pad captures gestures. */
    scrollEnabled?: boolean;
    /**
     * `full` covers the whole screen on phones. On wider screens it leaves a margin
     * around it. Its height never follows its content.
     */
    size?: "sm" | "md" | "lg" | "full";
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
