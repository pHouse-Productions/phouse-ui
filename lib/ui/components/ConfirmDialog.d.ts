import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
type ConfirmDialogBaseProps = SlotProps<"ConfirmDialog"> & {
    visible: boolean;
    onClose: () => void;
    /** The dialog stays open and busy until a returned promise settles. */
    onConfirm: () => void | Promise<void>;
    title: string;
    description?: string;
    /** Extra context, such as the record or recipients affected. */
    children?: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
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
