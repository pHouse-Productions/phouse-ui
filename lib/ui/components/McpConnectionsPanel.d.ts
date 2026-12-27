import { type SlotProps } from "../theme/slots.js";
export type McpConnectionStatus = "connected" | "connecting" | "disconnected" | "error";
export type McpClient = {
    id: string;
    /** Such as "Claude" or "ChatGPT". */
    name: string;
    /** What it may do, such as "jobs:read". */
    scopes: readonly string[];
    /** Ready to read, such as "Mar 3, 2026". */
    connectedLabel?: string;
    lastUsedLabel?: string;
};
export type McpConnectionsPanelProps = SlotProps<"McpConnectionsPanel"> & {
    /** The address people paste into their AI app. */
    endpointUrl: string;
    status: McpConnectionStatus;
    clients: readonly McpClient[];
    /** Runs after a person confirms. A rejected promise keeps the dialog open. */
    onRevoke?: (client: McpClient) => void | Promise<void>;
    /**
     * Runs on every copy. A phone has no clipboard without a native module, so copy
     * there yourself, for example with `expo-clipboard`. Return false when it did
     * not work.
     */
    onCopy?: (url: string, context: {
        copied: boolean;
    }) => void | boolean | Promise<void | boolean>;
    title?: string;
    description?: string;
    loading?: boolean;
    /** Why the connected apps did not load. */
    error?: string;
    onRetry?: () => void;
};
/** Where AI apps connect to this account, which ones have, and how to stop them. */
export declare const McpConnectionsPanel: ({ endpointUrl, status, clients, onRevoke, onCopy, title, description, loading, error, onRetry, styles: slotStyles, style, }: McpConnectionsPanelProps) => import("react").JSX.Element;
