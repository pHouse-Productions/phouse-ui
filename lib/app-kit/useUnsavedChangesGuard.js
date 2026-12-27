"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { ConfirmDialog, useUnsavedChanges, } from "../ui/index.js";
import { useEffect, useEffectEvent, useRef } from "react";
import { BackHandler } from "react-native";
import { useBrowserBack } from "./useBrowserBack.js";
const useNoPreventRemove = () => undefined;
/**
 * Asks before unsaved work is lost, whichever way someone leaves: the browser's
 * Back button, a closed tab, the Android back button, a swipe or your router.
 */
export const useUnsavedChangesGuard = (isDirty, options = {}) => {
    const { navigation, usePreventRemove = useNoPreventRemove, title = "Leave without saving?", description = "What you changed here is not saved yet.", confirmLabel = "Leave", cancelLabel = "Keep editing", } = options;
    const hasRouterHook = options.usePreventRemove !== undefined;
    const eventNavigation = options.usePreventRemove
        ? undefined
        : options.navigation;
    const unsaved = useUnsavedChanges(isDirty, {
        isActive: () => navigation ? (navigation.isFocused?.() ?? true) : !hasRouterHook,
        onLeave: () => {
            allowLeave();
            if (navigation?.goBack && navigation.canGoBack?.() !== false)
                navigation.goBack();
            else
                BackHandler.exitApp();
        },
    });
    // Two ways out can fire for one press. The last one is what the person meant.
    const wanted = useRef(null);
    const attempt = (proceed) => {
        const isAsking = wanted.current !== null;
        wanted.current = proceed;
        if (isAsking)
            return;
        void unsaved.confirmLeave().then((leave) => {
            const go = wanted.current;
            wanted.current = null;
            if (!leave)
                return;
            allowLeave();
            go?.();
        });
    };
    useBrowserBack(unsaved.isBlocking, attempt);
    const stopPreventing = usePreventRemove(unsaved.isBlocking, ({ data, repeat }) => attempt(repeat ?? (() => navigation?.dispatch(data.action))));
    const allowLeave = () => {
        unsaved.allowLeave();
        stopPreventing?.();
        released.current = true;
    };
    const released = useRef(false);
    useEffect(() => {
        released.current = false;
    }, [isDirty]);
    const onBeforeRemove = useEffectEvent((event) => {
        if (!isDirty || released.current)
            return;
        event.preventDefault();
        attempt(() => navigation?.dispatch(event.data.action));
    });
    useEffect(() => {
        if (!eventNavigation || !isDirty)
            return;
        // iOS finishes a swipe before anyone can ask, so turn it off meanwhile.
        eventNavigation.setOptions?.({ gestureEnabled: false });
        const unsubscribe = eventNavigation.addListener("beforeRemove", (event) => onBeforeRemove(event));
        return () => {
            unsubscribe();
            eventNavigation.setOptions?.({ gestureEnabled: true });
        };
    }, [eventNavigation, isDirty]);
    return {
        ...unsaved,
        allowLeave,
        dialog: (_jsx(ConfirmDialog, { visible: unsaved.isConfirming, onClose: unsaved.stay, onConfirm: unsaved.leave, variant: "destructive", title: title, description: description, confirmLabel: confirmLabel, cancelLabel: cancelLabel })),
    };
};
