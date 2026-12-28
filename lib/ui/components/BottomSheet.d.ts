import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import { type PanelDockProps } from "./overlayParts.js";
import { type DiscardGuardProps } from "./useDiscardGuard.js";
/** What a sheet or side panel draws, once something else decides when it closes. */
export type PlainPanelProps = SlotProps<"BottomSheet"> & PanelDockProps & {
    visible: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    /** Sits under the title, for a status badge or key figure. */
    headerAccessory?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    /**
     * Set false when the content brings its own scrolling list. `scrollRef` and
     * `scrollEnabled` then have nothing to act on.
     */
    scrollable?: boolean;
    /** Set true when the content draws its own title and close button. */
    hideHeader?: boolean;
    /** `full` makes a bottom sheet fill the screen. A side panel always does. */
    size?: "content" | "full";
    /** Closes the phone keyboard on open. Turn it off to keep someone typing. */
    dismissKeyboardOnOpen?: boolean;
    /** Links the panel to its trigger. Pass `useDisclosure().id`. */
    id?: string;
};
export type PanelProps = PlainPanelProps & DiscardGuardProps;
export declare const BottomSheet: (props: PanelProps) => import("react").JSX.Element;
/** A sheet that never asks before it closes. */
export declare const PlainSheet: (props: PlainPanelProps) => import("react").JSX.Element;
/** Asks before unsaved changes go, whichever kind of panel holds them. */
export declare const GuardedPanel: ({ dirty, dirtyMessage, confirmDiscard, onClose, render, ...props }: PanelProps & {
    render: (props: PlainPanelProps) => ReactNode;
}) => import("react").JSX.Element;
