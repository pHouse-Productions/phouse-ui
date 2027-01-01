"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useEffectEvent, useRef, useState, } from "react";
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
    const { visible, onClose, onConfirm, title, description, children, variant = "default", acknowledgement, confirmLabel = "Confirm", cancelLabel = "Cancel", confirmDisabled = false, loading, error, formatError, dismissKeyboardOnOpen, styles: slotStyles, style, } = props;
    const { spacing } = useTheme();
    const styles = useStyles();
    const slot = useSlots("ConfirmDialog", slotStyles);
    const needsAcknowledgement = variant === "destructive-hitl";
    const isControlled = loading !== undefined || error !== undefined;
    const returnedPromise = useRef(false);
    const hitl = useHitlConfirm({
        onConfirm: () => {
            const result = onConfirm();
            returnedPromise.current = result instanceof Promise;
            return result;
        },
        requiresAcknowledgement: needsAcknowledgement,
    });
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        // Every opening needs a fresh acknowledgement.
        if (visible)
            hitl.reset();
    }
    // An `error` that arrives with the promise needs a render to get here.
    const [isSettled, setSettled] = useState(false);
    const closeAfterSuccess = useEffectEvent(() => {
        setSettled(false);
        if (!error)
            onClose();
    });
    useEffect(() => {
        if (isSettled)
            closeAfterSuccess();
    }, [isSettled]);
    const confirm = async () => {
        if (!(await hitl.confirm()))
            return;
        if (!isControlled)
            return onClose();
        if (returnedPromise.current)
            return setSettled(true);
        // The request only started, so the tick they gave still counts.
        if (needsAcknowledgement)
            hitl.setAcknowledged(true);
    };
    const isBusy = hitl.isPending || loading === true;
    const problem = error !== undefined
        ? error || null
        : hitl.hasFailed
            ? formatError?.(hitl.error)?.trim() ||
                "Check your connection and try again."
            : null;
    const hasBody = Boolean(children) || needsAcknowledgement || problem !== null;
    return (_jsx(DialogPanel, { visible: visible, onClose: onClose, title: title, description: description, size: "sm", busy: isBusy, dismissKeyboardOnOpen: dismissKeyboardOnOpen, role: "alertdialog", styles: {
            root: slot("root", undefined, style),
            backdrop: slot("backdrop"),
            header: slot("header"),
            title: slot("title"),
            description: slot("description"),
            body: slot("body"),
            footer: slot("footer"),
        }, footer: _jsxs(_Fragment, { children: [_jsx(Button, { variant: "outline", onPress: () => onClose(), disabled: isBusy, style: slot("cancelButton"), children: cancelLabel }), _jsx(Button, { variant: variant === "default" ? "primary" : "danger", onPress: () => void confirm(), disabled: (confirmDisabled || !hitl.canConfirm) && !isBusy, loading: isBusy, style: slot("confirmButton"), testID: "confirm-action", children: confirmLabel })] }), children: hasBody && (_jsxs(View, { style: styles.body, children: [children, needsAcknowledgement && (_jsx(Checkbox, { tone: "danger", label: acknowledgement ?? "", checked: hitl.acknowledged, onCheckedChange: hitl.setAcknowledged, disabled: isBusy, style: slot("acknowledgement") })), _jsx(Collapsible, { open: problem !== null, gap: spacing.lg, unmountOnCollapse: true, children: problem !== null && (_jsx(Banner, { tone: "danger", title: "That did not go through", children: problem })) })] })) }));
};
/** Use for deletes, payments and anything sent outside the organization. */
export const DoubleConfirmDialog = (props) => (_jsx(ConfirmDialog, { ...props, variant: "destructive-hitl" }));
const useStyles = createThemedStyles(({ spacing }) => ({
    body: { gap: spacing.lg },
}));
