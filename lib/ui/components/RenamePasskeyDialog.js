"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { useAsyncAction } from "../hooks/useAsyncAction.js";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";
import { Input } from "./Input.js";
/** Asks for another name, and stays open with a message when saving fails. */
export const RenamePasskeyDialog = ({ visible, currentName, onClose, onSave, }) => {
    const saving = useAsyncAction();
    const [name, setName] = useState(currentName);
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        // Every opening starts from the saved name.
        if (visible) {
            setName(currentName);
            saving.clearError();
        }
    }
    const nextName = name.trim();
    const save = async () => {
        if (nextName === "")
            return;
        if (nextName === currentName)
            return onClose();
        const saved = await saving.run(() => onSave(nextName), "The name was not saved. Try again.");
        if (saved.ok)
            onClose();
    };
    return (_jsx(Dialog, { visible: visible, onClose: onClose, title: "Rename passkey", size: "sm", busy: saving.isPending, dismissKeyboardOnOpen: false, footer: _jsxs(_Fragment, { children: [_jsx(Button, { variant: "outline", onPress: () => onClose(), disabled: saving.isPending, children: "Cancel" }), _jsx(Button, { onPress: () => void save(), loading: saving.isPending, disabled: nextName === "", testID: "passkey-rename-save", children: "Save name" })] }), children: _jsx(Input, { label: "Name", value: name, onChangeText: (next) => {
                setName(next);
                saving.clearError();
            }, error: saving.error ?? undefined, disabled: saving.isPending, autoFocus: true, autoCorrect: false, returnKeyType: "done", submitBehavior: "submit", onSubmitEditing: () => void save(), testID: "passkey-rename-name" }) }));
};
