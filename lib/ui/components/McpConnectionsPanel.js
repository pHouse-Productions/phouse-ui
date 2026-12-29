"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Check from "lucide-react-native/icons/check";
import Copy from "lucide-react-native/icons/copy";
import Plug from "lucide-react-native/icons/plug";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useAsyncAction } from "../hooks/useAsyncAction.js";
import { useClipboard } from "../platform/clipboard.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { Badge } from "./Badge.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { EmptyState } from "./EmptyState.js";
import { SettingsGroup } from "./SettingsGroup.js";
import { SettingsRow } from "./SettingsRow.js";
import { Skeleton } from "./Skeleton.js";
import { Heading, Text } from "./Text.js";
const statusBadges = {
    connected: { tone: "success", label: "Connected" },
    connecting: { tone: "accent", label: "Connecting" },
    disconnected: { tone: "neutral", label: "Not connected" },
    error: { tone: "danger", label: "Not working" },
};
const describeClient = ({ connectedLabel, lastUsedLabel }) => [
    connectedLabel && `Connected ${connectedLabel}`,
    lastUsedLabel && `Last used ${lastUsedLabel}`,
]
    .filter(Boolean)
    .join(" · ");
/** Where AI apps connect to this account, which ones have, and how to stop them. */
export const McpConnectionsPanel = ({ endpointUrl, status, clients, onRevoke, onCopy, title = "AI connections", description = "Paste this address into an AI app to let it work with your account.", loading = false, error, onRetry, styles: slotStyles, style, }) => {
    const { density, spacing } = useTheme();
    const styles = useStyles();
    const slot = useSlots("McpConnectionsPanel", slotStyles);
    // Stays set while the dialog fades out.
    const [revoking, setRevoking] = useState(null);
    const [isConfirming, setConfirming] = useState(false);
    const badge = statusBadges[status];
    return (_jsxs(View, { style: slot("root", styles.root, style), testID: "mcp-panel", children: [_jsxs(View, { style: slot("header", styles.header), children: [_jsxs(View, { style: styles.titleLine, children: [_jsx(Heading, { level: 3, style: slot("title", styles.title), children: title }), _jsx(Badge, { tone: badge.tone, dot: true, children: badge.label })] }), _jsx(Text, { variant: "label", tone: "muted", style: slot("description", styles.quiet), children: description })] }), _jsx(Endpoint, { url: endpointUrl, onCopy: onCopy, slot: slot }), _jsx(Collapsible, { open: Boolean(error), gap: getDensityScale(density).space(spacing.lg), unmountOnCollapse: true, children: error && (_jsx(Banner, { tone: "danger", title: "The connected apps did not load", action: onRetry && (_jsx(Button, { size: "sm", variant: "outline", onPress: () => onRetry(), testID: "mcp-retry", children: "Try again" })), children: error })) }), loading && clients.length === 0 ? (_jsx(Skeleton, { variant: "card", lines: 2, "aria-label": "Loading connected apps" })) : ((clients.length > 0 || !error) && (_jsxs(SettingsGroup, { title: "Connected apps", children: [clients.length === 0 && (_jsx(EmptyState, { icon: Plug, title: "No apps connected", description: "An app shows up here after you approve it." })), clients.map((client) => (_jsx(SettingsRow, { label: client.name, description: describeClient(client) || undefined, accessory: onRevoke && (_jsx(Button, { size: "sm", variant: "ghost", "aria-label": `Revoke ${client.name}`, onPress: () => {
                                setRevoking(client);
                                setConfirming(true);
                            }, testID: `mcp-revoke-${client.id}`, children: "Revoke" })), children: client.scopes.length > 0 && (_jsx(View, { role: "list", style: styles.scopes, children: client.scopes.map((scope) => (_jsx(View, { role: "listitem", children: _jsx(Badge, { size: "sm", styles: { label: { textTransform: "none" } }, style: slot("scope"), children: scope }) }, scope))) })) }, client.id)))] }))), _jsx(ConfirmDialog, { visible: isConfirming, onClose: () => setConfirming(false), onConfirm: async () => {
                    if (revoking)
                        await onRevoke?.(revoking);
                }, variant: "destructive", title: `Revoke ${revoking?.name ?? "this app"}?`, description: "It loses access right away. To use it again, connect it again.", confirmLabel: "Revoke access" })] }));
};
const copiedMs = 2000;
const Endpoint = ({ url, onCopy, slot, }) => {
    const { spacing } = useTheme();
    const styles = useStyles();
    const [state, setState] = useState("idle");
    const clipboard = useClipboard();
    const copying = useAsyncAction();
    useEffect(() => {
        if (state !== "copied")
            return;
        const timer = setTimeout(() => setState("idle"), copiedMs);
        return () => clearTimeout(timer);
    }, [state]);
    const copy = async () => {
        const result = await copying.run(async () => {
            const copied = await clipboard.copyText(url);
            if (!onCopy)
                return copied;
            const answer = await onCopy(url, { copied });
            return copied || answer !== false;
        }, "");
        setState(result.ok && result.value ? "copied" : "failed");
    };
    return (_jsxs(View, { style: styles.endpointBlock, children: [_jsxs(View, { style: slot("endpoint", styles.endpoint), children: [_jsx(Text, { variant: "mono", selectable: true, "aria-label": `Address: ${url}`, style: slot("endpointText", styles.endpointText), testID: "mcp-endpoint", children: url }), _jsx(Button, { size: "sm", variant: "outline", leftIcon: state === "copied" ? Check : Copy, onPress: () => void copy(), testID: "mcp-copy", children: state === "copied" ? "Copied" : "Copy" })] }), _jsx(Collapsible, { open: state === "failed", gap: spacing.sm, unmountOnCollapse: true, children: state === "failed" && (_jsx(Text, { variant: "label", tone: "muted", role: "status", style: styles.quiet, children: "Copying does not work here. Select the address and copy it yourself." })) })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing }) => {
    const { space } = getDensityScale(density);
    return {
        root: { alignSelf: "stretch", gap: space(spacing.lg) },
        header: { gap: spacing.xs },
        titleLine: {
            alignItems: "center",
            columnGap: spacing.md,
            flexDirection: "row",
            flexWrap: "wrap",
            rowGap: spacing.xs,
        },
        title: { flexShrink: 1 },
        quiet: { fontWeight: "400" },
        endpointBlock: { gap: spacing.sm },
        endpoint: {
            alignItems: "center",
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
            borderRadius: radii.md,
            borderWidth: borders.width,
            flexDirection: "row",
            gap: spacing.md,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
        },
        endpointText: { flex: 1, minWidth: 0 },
        scopes: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
    };
});
