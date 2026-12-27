"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import KeyRound from "lucide-react-native/icons/key-round";
import Pencil from "lucide-react-native/icons/pencil";
import Plus from "lucide-react-native/icons/plus";
import { useState } from "react";
import { View } from "react-native";
import { useAsyncAction } from "../hooks/useAsyncAction.js";
import { usePasskeyAction } from "../hooks/usePasskeyAction.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { EmptyState } from "./EmptyState.js";
import { IconButton } from "./IconButton.js";
import { RenamePasskeyDialog } from "./RenamePasskeyDialog.js";
import { SettingsGroup } from "./SettingsGroup.js";
import { SettingsRow } from "./SettingsRow.js";
const describeDates = ({ createdLabel, lastUsedLabel }) => [
    createdLabel && `Added ${createdLabel}`,
    lastUsedLabel && `Last used ${lastUsedLabel}`,
]
    .filter(Boolean)
    .join(" · ");
/** The passkeys of one account, with a way to add and remove them. */
export const PasskeyList = ({ passkeys, onAdd, onRemove, onRename, title = "Passkeys", description = "Sign in with your fingerprint, face or screen lock.", error, onRetry, styles: slotStyles, style, }) => {
    const { spacing } = useTheme();
    const styles = useStyles();
    const slot = useSlots("PasskeyList", slotStyles);
    const adding = useAsyncAction();
    const passkey = usePasskeyAction(adding, "The passkey was not added. Try again.");
    // Stays set while the dialog fades out.
    const [removing, setRemoving] = useState(null);
    const [isConfirming, setConfirming] = useState(false);
    const [renaming, setRenaming] = useState(null);
    const [isRenaming, setRenamingOpen] = useState(false);
    const addButton = onAdd && (_jsx(Button, { variant: "outline", size: "sm", leftIcon: Plus, onPress: () => void passkey.prompt(onAdd), loading: adding.isPending, testID: "passkey-add", children: "Add a passkey" }));
    return (_jsxs(View, { style: slot("root", styles.root, style), testID: "passkey-list", children: [_jsxs(SettingsGroup, { title: title, description: description, children: [passkeys.length === 0 && !error && (_jsx(EmptyState, { icon: KeyRound, title: "No passkeys yet", description: "Add one to sign in without waiting for a code.", action: addButton })), passkeys.map((item) => (_jsx(SettingsRow, { icon: KeyRound, label: item.name, description: describeDates(item) || undefined, accessory: (onRename || onRemove) && (_jsxs(View, { style: styles.rowActions, children: [onRename && (_jsx(IconButton, { icon: Pencil, size: "sm", "aria-label": `Rename ${item.name}`, onPress: () => {
                                        setRenaming(item);
                                        setRenamingOpen(true);
                                    }, testID: `passkey-rename-${item.id}` })), onRemove && (_jsx(Button, { size: "sm", variant: "ghost", "aria-label": `Remove ${item.name}`, onPress: () => {
                                        setRemoving(item);
                                        setConfirming(true);
                                    }, testID: `passkey-remove-${item.id}`, children: "Remove" }))] })) }, item.id))), error && (_jsx(Banner, { tone: "danger", title: error, action: onRetry && (_jsx(Button, { size: "sm", variant: "outline", onPress: () => onRetry(), children: "Try again" })) }))] }), _jsx(Collapsible, { open: passkey.notice !== null, gap: spacing.md, unmountOnCollapse: true, children: passkey.notice && (_jsx(Banner, { tone: "info", title: passkey.notice.title, onDismiss: passkey.clearNotice, children: passkey.notice.message })) }), _jsx(Collapsible, { open: Boolean(adding.error), gap: spacing.md, unmountOnCollapse: true, children: adding.error && _jsx(Banner, { tone: "danger", title: adding.error }) }), (passkeys.length > 0 || error) && addButton, _jsx(ConfirmDialog, { visible: isConfirming, onClose: () => setConfirming(false), onConfirm: async () => {
                    if (removing)
                        await onRemove?.(removing);
                }, variant: "destructive", title: `Remove ${removing?.name ?? "this passkey"}?`, description: "That device can no longer sign in with it. You can add it again later.", confirmLabel: "Remove passkey" }), onRename && (_jsx(RenamePasskeyDialog, { visible: isRenaming, currentName: renaming?.name ?? "", onClose: () => setRenamingOpen(false), onSave: async (name) => {
                    if (renaming)
                        await onRename(renaming.id, name);
                } }))] }));
};
const useStyles = createThemedStyles(({ spacing }) => ({
    root: { alignSelf: "stretch", gap: spacing.md },
    rowActions: { alignItems: "center", flexDirection: "row" },
}));
