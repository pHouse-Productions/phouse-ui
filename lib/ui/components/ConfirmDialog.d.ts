import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
type ConfirmDialogBaseProps = SlotProps<"ConfirmDialog"> & {
    visible: boolean;
    onClose: () => void;
    /**
     * The dialog stays open and busy until a returned promise settles, and closes when it
     * went through. With `loading` or `error`, a handler that returns nothing leaves the
     * dialog open, and you close it.
     */
    onConfirm: () => void | Promise<void>;
    title: string;
    description?: string;
    /** Extra context, such as the record or recipients affected. */
    children?: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    /**
     * Keeps the confirm button off until your own conditions are met, such as a reason
     * being filled in. An acknowledgement still has to be ticked too.
     */
    confirmDisabled?: boolean;
    /** Your own request is running, such as a mutation's `isPending`. */
    loading?: boolean;
    /**
     * Why it did not go through, in words for people. With `null` nothing went wrong. It
     * replaces the dialog's own message, so clear it when they try again.
     */
    error?: string | null;
    /**
     * Turns what `onConfirm` threw into words for people. Without it, or without an
     * answer, the message asks to check the connection.
     */
    formatError?: (error: unknown) => string | undefined;
    /** Closes the phone keyboard on open. Turn it off to keep someone typing. */
    dismissKeyboardOnOpen?: boolean;
};
export type ConfirmDialogProps = ConfirmDialogBaseProps & ({
    variant?: "default" | "destructive";
    acknowledgement?: never;
} | {
    /** Human-in-the-loop: the red button unlocks after acknowledgement. */
    variant: "destructive-hitl";
    acknowledgement: string;
});
export declare const ConfirmDialog: (props: ConfirmDialogProps) => import("react").JSX.Element;
export type DoubleConfirmDialogProps = ConfirmDialogBaseProps & {
    acknowledgement: string;
};
/** Use for deletes, payments and anything sent outside the organization. */
export declare const DoubleConfirmDialog: (props: DoubleConfirmDialogProps) => import("react").JSX.Element;
export {};
