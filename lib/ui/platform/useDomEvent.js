"use client";
import { useEffect, useEffectEvent } from "react";
import { toElement } from "./web.js";
/**
 * Listens to a browser event React Native Web does not pass on, such as `drop`
 * or `paste`. Does nothing on a phone.
 */
export const useDomEvent = (ref, type, onEvent) => {
    const handle = useEffectEvent(onEvent);
    useEffect(() => {
        const element = toElement(ref.current);
        if (!element)
            return;
        const listener = (event) => handle(event);
        element.addEventListener(type, listener);
        return () => element.removeEventListener(type, listener);
    }, [ref, type]);
};
