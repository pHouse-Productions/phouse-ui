"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import { Platform } from "react-native";
const getBrowser = () => Platform.OS === "web" && typeof window !== "undefined" ? window : null;
/** Where the page sits in the tab's history, in browsers that tell. */
const getIndex = (browser) => {
    // Older browsers have no Navigation API, whatever the types say.
    const { navigation } = browser;
    return navigation?.currentEntry?.index ?? null;
};
/**
 * Holds back the browser's Back and Forward buttons while `isActive`. By the time
 * a page hears about one, the address has already changed. So this puts the
 * address back before the router notices, asks, and then goes for real.
 */
export const useBrowserBack = (isActive, onAttempt) => {
    const attempt = useEffectEvent(onAttempt);
    /** Set while the address is on its way back to this page. */
    const restoring = useRef(false);
    /** Lets the next step through, after someone chose to leave. */
    const passing = useRef(false);
    useEffect(() => {
        const browser = getBrowser();
        if (!isActive || !browser)
            return;
        let home = getIndex(browser);
        passing.current = false;
        restoring.current = false;
        const onPopState = (event) => {
            const index = getIndex(browser);
            if (restoring.current) {
                event.stopImmediatePropagation();
                // Someone pressed Back again before the address was home.
                if (home !== null && index !== null && index !== home)
                    return browser.history.go(home - index);
                restoring.current = false;
                return;
            }
            if (passing.current) {
                passing.current = false;
                home = index;
                return;
            }
            // Without an index, assume the Back button.
            const step = home === null || index === null ? -1 : index - home;
            if (step === 0)
                return; // A link to a place on this page.
            event.stopImmediatePropagation();
            restoring.current = true;
            browser.history.go(-step);
            attempt(() => {
                passing.current = true;
                browser.history.go(step);
            });
        };
        // The page can add entries of its own, such as a changed tab.
        const onEntryChange = (event) => {
            if (event.navigationType !== "traverse")
                home = getIndex(browser);
        };
        const { navigation } = browser;
        // Captures, so it runs before the router's own listener.
        browser.addEventListener("popstate", onPopState, true);
        navigation?.addEventListener("currententrychange", onEntryChange);
        return () => {
            browser.removeEventListener("popstate", onPopState, true);
            navigation?.removeEventListener("currententrychange", onEntryChange);
        };
    }, [isActive]);
};
