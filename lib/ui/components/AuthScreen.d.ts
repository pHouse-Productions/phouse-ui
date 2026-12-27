import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import type { PasskeyAction } from "./passkeyModel.js";
export type AuthScreenProps = SlotProps<"AuthScreen"> & {
    brand: {
        title: string;
        subtitle?: string;
        logo?: ReactNode;
    };
    /** Emails a code. A rejected promise shows its message. */
    onSendCode: (email: string) => void | Promise<void>;
    /** Checks the code and signs the person in. */
    onVerify: (email: string, code: string) => void | Promise<void>;
    /**
     * Opens the passkey prompt. Resolve to `{ status: "cancelled" }` or
     * `{ status: "unsupported" }` for a calm note instead of an error.
     */
    onPasskey?: PasskeyAction;
    footer?: ReactNode;
    initialEmail?: string;
    /** Digits in the code. Defaults to 6. */
    codeLength?: number;
    /** Wait before another code can be sent. Defaults to 30. */
    resendSeconds?: number;
};
/**
 * Sign-in with an emailed code, and a passkey if you offer one. It calls your
 * functions and knows no auth service. Put it in a `KeyboardSafeView` to fill a
 * screen.
 */
export declare const AuthScreen: ({ brand, onSendCode, onVerify, onPasskey, footer, initialEmail, codeLength, resendSeconds, styles: slotStyles, style, }: AuthScreenProps) => import("react").JSX.Element;
