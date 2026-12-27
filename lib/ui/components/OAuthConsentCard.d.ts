import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
export type OAuthScope = {
    id: string;
    /** In plain words, such as "Change your jobs". */
    label: string;
    description?: string;
    /** What the app could do with it. Use `destructive` for deletes and payments. */
    access: "read" | "write" | "destructive";
};
export type OAuthConsentCardProps = SlotProps<"OAuthConsentCard"> & {
    client: {
        name: string;
        subtitle?: string;
        icon?: ReactNode;
        /** Where the browser goes afterwards, such as "claude.ai". */
        redirectHost: string;
    };
    scopes: readonly OAuthScope[];
    /** Who is signed in now. */
    account: {
        email: string;
        name?: string;
    };
    /** A rejected promise shows its message. */
    onApprove: () => void | Promise<void>;
    onDeny: () => void | Promise<void>;
    /**
     * Asks once more before approving. `elevated` covers write and destructive
     * permissions. Defaults to `destructive`.
     */
    confirmFor?: "elevated" | "destructive" | "never";
};
/** The page where a person decides what another app may do with their account. */
export declare const OAuthConsentCard: ({ client, scopes, account, onApprove, onDeny, confirmFor, styles: slotStyles, style, }: OAuthConsentCardProps) => import("react").JSX.Element;
