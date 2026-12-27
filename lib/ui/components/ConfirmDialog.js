"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from "react";
import { View } from "react-native";
import { useHitlConfirm } from "../hooks/useHitlConfirm.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Checkbox } from "./Checkbox.js";
import { Collapsible } from "./Collapsible.js";
import { DialogPanel } from "./DialogPanel.js";
export const ConfirmDialog = (props) => {
    const { visible, onClose, onConfirm, title, description, children, variant = "default", acknowledgement, confirmLabel = "Confirm", cancelLabel = "Cancel", dismissKeyboardOnOpen, styles: slotStyles, style, } = props;
    const { spacing } = useTheme();
    const styles = useStyles();
    const slot = useSlots("ConfirmDialog", slotStyles);
    const needsAcknowledgement = variant === "destructive-hitl";
    const hitl = useHitlConfirm({
        onConfirm,
        requiresAcknowledgement: needsAcknowledgement,
    });
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        // Every opening needs a fresh acknowledgement.
        if (visible)
            hitl.reset();
    }
    const confirm = async () => {
        if (await hitl.confirm())
            onClose();
    };
    const hasBody = Boolean(children) || needsAcknowledgement || hitl.hasFailed;
    return (_jsx(DialogPanel, { visible: visible, onClose: onClose, title: title, description: description, size: "sm", busy: hitl.isPending, dismissKeyboardOnOpen: dismissKeyboardOnOpen, role: "alertdialog", styles: {
            root: slot("root", undefined, style),
            backdrop: slot("backdrop"),
            header: slot("header"),
            title: slot("title"),
            description: slot("description"),
            body: slot("body"),
            footer: slot("footer"),
        }, footer: _jsxs(_Fragment, { children: [_jsx(Button, { variant: "outline", onPress: onClose, disabled: hitl.isPending, style: slot("cancelButton"), children: cancelLabel }), _jsx(Button, { variant: variant === "default" ? "primary" : "danger", onPress: () => void confirm(), disabled: !hitl.canConfirm && !hitl.isPending, loading: hitl.isPending, style: slot("confirmButton"), testID: "confirm-action", children: confirmLabel })] }), children: hasBody && (_jsxs(View, { style: styles.body, children: [children, needsAcknowledgement && (_jsx(Checkbox, { tone: "danger", label: acknowledgement ?? "", checked: hitl.acknowledged, onCheckedChange: hitl.setAcknowledged, disabled: hitl.isPending, style: slot("acknowledgement") })), _jsx(Collapsible, { open: hitl.hasFailed, gap: spacing.lg, unmountOnCollapse: true, children: hitl.hasFailed && (_jsx(Banner, { tone: "danger", title: "That did not go through", children: "Check your connection and try again." })) })] })) }));
};
/** Use for deletes, payments and anything sent outside the organization. */
export const DoubleConfirmDialog = (props) => (_jsx(ConfirmDialog, { ...props, variant: "destructive-hitl" }));
const useStyles = createThemedStyles(({ spacing }) => ({
    body: { gap: spacing.lg },
}));
