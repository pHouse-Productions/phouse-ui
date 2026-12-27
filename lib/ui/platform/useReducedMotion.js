"use client";
import { useContext, useEffect, useState } from "react";
import { AccessibilityInfo, Platform } from "react-native";
import { ThemeContext } from "../theme/ThemeContext.js";
import { getBrowserWindow } from "./web.js";
/** The browser's setting, or null on a phone and where it cannot be asked. */
const getMotionQuery = () => {
    const browser = getBrowserWindow();
    return typeof browser?.matchMedia === "function"
        ? browser.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
};
const readsNow = () => getMotionQuery()?.matches ?? false;
/** What the device asks for. It listens only while `enabled`. */
export const useDeviceReducedMotion = (enabled) => {
    const [reduced, setReduced] = useState(() => enabled && readsNow());
    useEffect(() => {
        if (!enabled)
            return;
        if (Platform.OS === "web") {
            const query = getMotionQuery();
            if (!query)
                return;
            const update = () => setReduced(query.matches);
            update();
            query.addEventListener("change", update);
            return () => query.removeEventListener("change", update);
        }
        let active = true;
        AccessibilityInfo.isReduceMotionEnabled().then((value) => {
            if (active)
                setReduced(value);
        }, 
        // A device that cannot say moves as usual.
        () => undefined);
        const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
        return () => {
            active = false;
            subscription.remove();
        };
    }, [enabled]);
    return reduced;
};
/**
 * True when movement should be skipped: the provider's `reducedMotion`, or what
 * the device asks for. Go straight to the end state then.
 */
export const useReducedMotion = () => {
    const given = useContext(ThemeContext)?.reducedMotion;
    const device = useDeviceReducedMotion(given === undefined);
    return given ?? device;
};
