import { type SlotProps } from "../theme/slots.js";
import type { PasskeyAction } from "./passkeyModel.js";
export type Passkey = {
    id: string;
    /** The device or name, such as "Work laptop". */
    name: string;
    /** Ready to read, such as "Mar 3, 2026". */
    createdLabel?: string;
    lastUsedLabel?: string;
};
export type PasskeyListProps = SlotProps<"PasskeyList"> & {
    passkeys: readonly Passkey[];
    /**
     * Opens the prompt for a new passkey. Resolve to `{ status: "cancelled" }` or
     * `{ status: "unsupported" }` for a calm note instead of an error.
     */
    onAdd?: PasskeyAction;
    /** Runs after a person confirms. A rejected promise keeps the dialog open. */
    onRemove?: (passkey: Passkey) => void | Promise<void>;
    /**
     * Saves a new name, already trimmed. Adds a rename button to each passkey. A rejected
     * promise keeps the dialog open with its message.
     */
    onRename?: (id: string, nextName: string) => void | Promise<void>;
    title?: string;
    description?: string;
    /** Why the list did not load. */
    error?: string;
    onRetry?: () => void;
};
/** The passkeys of one account, with a way to add and remove them. */
export declare const PasskeyList: ({ passkeys, onAdd, onRemove, onRename, title, description, error, onRetry, styles: slotStyles, style, }: PasskeyListProps) => import("react").JSX.Element;
