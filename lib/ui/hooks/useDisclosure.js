"use client";
import { useEffect, useEffectEvent, useId } from "react";
import { dismissKeyboard } from "../keyboard/keyboard.js";
import { useControllableState } from "../platform/useControllableState.js";
import { useDismissLayer } from "../platform/useDismissLayer.js";
import { webProps } from "../platform/web.js";
/** Open state for anything that shows and hides. */
export const useDisclosure = ({ isOpen: controlled, defaultOpen = false, onOpenChange, closeOnEscape = true, dismissKeyboardOnOpen = true, id: givenId, } = {}) => {
    const ownId = useId();
    const id = givenId ?? ownId;
    const [isOpen, setOpen] = useControllableState(controlled, defaultOpen, onOpenChange);
    const open = () => setOpen(true);
    const close = () => setOpen(false);
    const toggle = () => setOpen(!isOpen);
    useDismissLayer({ active: isOpen && closeOnEscape, onDismiss: close });
    const onOpened = useEffectEvent(() => {
        if (dismissKeyboardOnOpen)
            dismissKeyboard();
    });
    useEffect(() => {
        if (isOpen)
            onOpened();
    }, [isOpen]);
    return {
        isOpen,
        open,
        close,
        toggle,
        id,
        getTriggerProps: () => ({
            onPress: toggle,
            "aria-expanded": isOpen,
            // The content may not exist while closed.
            ...webProps({ "aria-controls": isOpen ? id : undefined }),
        }),
        getOverlayProps: ({ role = "region", modal = false, "aria-label": label, } = {}) => ({
            id,
            role,
            "aria-label": label,
            ...(modal && {
                "aria-modal": true,
                accessibilityViewIsModal: true,
                tabIndex: -1,
            }),
        }),
    };
};
