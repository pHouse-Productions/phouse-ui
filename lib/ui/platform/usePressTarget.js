"use client";
import { useCallback, useEffect, useRef, } from "react";
import { useWebTitle } from "./useWebTitle.js";
import { isWeb, toElement } from "./web.js";
/**
 * What `Button` and `IconButton` share besides their looks: a tooltip, and presses
 * that stay with the button.
 *
 * A button that is off takes no presses, so they would reach the row behind it. With
 * `stopPropagation` the browser's click ends here, and a phone's touch does too.
 */
export const usePressTarget = ({ ref, title, stopPropagation, inactive, }) => {
    const own = useRef(null);
    const attach = useCallback((node) => {
        own.current = node;
        if (typeof ref === "function")
            return ref(node);
        if (ref)
            ref.current = node;
    }, [ref]);
    useWebTitle(own, title);
    const swallows = stopPropagation && inactive;
    useEffect(() => {
        const element = toElement(own.current);
        if (!element || !swallows)
            return;
        const stop = (event) => event.stopPropagation();
        element.addEventListener("click", stop);
        return () => element.removeEventListener("click", stop);
    }, [swallows]);
    // A disabled Pressable lets a touch through, so on a phone it stays on and does
    // nothing.
    const holdsTouch = swallows && !isWeb;
    return {
        holdsTouch,
        targetProps: {
            ref: attach,
            // Even `false` here would replace what `aria-disabled` tells a screen reader.
            ...(holdsTouch ? { "aria-disabled": true } : { disabled: inactive }),
        },
        handlePress: (press) => (event) => {
            if (stopPropagation)
                event.stopPropagation();
            if (!inactive)
                press?.(event);
        },
    };
};
