"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BackHandler, Platform } from "react-native";
import { hasOpenLayer } from "../platform/useDismissLayer.js";
import { getBrowserWindow } from "../platform/web.js";
import { useLeaveQuestion } from "./useLeaveQuestion.js";
/**
 * Asks before unsaved work is lost: when a browser tab closes or reloads, and on
 * the Android back button. It knows no router. `useUnsavedChangesGuard` in
 * app-kit adds the browser's back button and screen navigation.
 */
export const useUnsavedChanges = (isDirty, { confirm, onLeave, isActive } = {}) => {
    const question = useLeaveQuestion(confirm);
    // The ref answers at once, for a screen that leaves right after a save. The
    // state lets a router's own guard follow along.
    const released = useRef(false);
    const [isReleased, setReleased] = useState(false);
    const allowLeave = () => {
        released.current = true;
        setReleased(true);
    };
    const [wasDirty, setWasDirty] = useState(isDirty);
    if (isDirty !== wasDirty) {
        setWasDirty(isDirty);
        setReleased(false);
    }
    useEffect(() => {
        released.current = false;
    }, [isDirty]);
    const mustAsk = () => isDirty && !released.current;
    const confirmLeave = async () => {
        if (!mustAsk())
            return true;
        const leave = await question.ask();
        // Leaving can pass through several exits. One "yes" covers them all.
        if (leave)
            allowLeave();
        return leave;
    };
    const onUnload = useEffectEvent((event) => {
        if (!mustAsk())
            return;
        event.preventDefault();
        // Older browsers show their question only for a set `returnValue`.
        event.returnValue = true;
    });
    const onBack = useEffectEvent(() => {
        // An open dialog or drawer closes first, and asks for itself.
        if (hasOpenLayer() || !mustAsk() || isActive?.() === false)
            return false;
        void confirmLeave().then((leave) => {
            if (leave)
                (onLeave ?? BackHandler.exitApp)();
        });
        return true;
    });
    useEffect(() => {
        if (!isDirty)
            return;
        if (Platform.OS === "web") {
            const browser = getBrowserWindow();
            if (!browser)
                return;
            const listener = (event) => onUnload(event);
            browser.addEventListener("beforeunload", listener);
            return () => browser.removeEventListener("beforeunload", listener);
        }
        const subscription = BackHandler.addEventListener("hardwareBackPress", () => onBack());
        return () => subscription.remove();
    }, [isDirty]);
    return {
        isDirty,
        isBlocking: isDirty && !isReleased,
        isConfirming: question.isOpen,
        confirmLeave,
        leave: () => question.answer(true),
        stay: () => question.answer(false),
        allowLeave,
    };
};
