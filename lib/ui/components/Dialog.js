"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { DialogPanel } from "./DialogPanel.js";
import { DiscardDialog } from "./DiscardDialog.js";
import { useDiscardGuard } from "./useDiscardGuard.js";
export const Dialog = ({ dirty, dirtyMessage, confirmDiscard, onClose, ...props }) => {
    const { visible } = props;
    const guard = useDiscardGuard({ visible, onClose, dirty, confirmDiscard });
    return (_jsxs(_Fragment, { children: [_jsx(DialogPanel, { ...props, onClose: guard.requestClose }), _jsx(DiscardDialog, { ...guard.dialogProps, description: dirtyMessage })] }));
};
