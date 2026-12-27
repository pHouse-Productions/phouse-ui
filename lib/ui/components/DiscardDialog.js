"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { ConfirmDialog } from "./ConfirmDialog.js";
/** The question a panel with unsaved changes asks before it closes. */
export const DiscardDialog = ({ visible, onLeave, onStay, description = "What you changed here is not saved yet.", }) => (_jsx(ConfirmDialog, { visible: visible, onClose: onStay, onConfirm: onLeave, variant: "destructive", title: "Discard your changes?", description: description, confirmLabel: "Discard", cancelLabel: "Keep editing" }));
