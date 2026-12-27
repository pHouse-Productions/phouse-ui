"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useEffectEvent, useRef } from "react";
import { Animated, } from "react-native";
import { outOfReach } from "../platform/outOfReach.js";
import { useLastContent } from "../platform/useLastContent.js";
import { usePresence } from "../platform/usePresence.js";
const fade = { opacity: 0 };
/** Shows and removes something with a movement each way. */
export const Presence = ({ visible, children, from = fade, animateOnMount = true, spring, duration, onExited, style, ...props }) => {
    const { mounted, progress } = usePresence(visible, {
        appear: animateOnMount,
        enter: duration,
        spring,
    });
    const content = useLastContent(visible, typeof children === "function" ? children(progress) : children);
    const wasMounted = useRef(mounted);
    const reportExited = useEffectEvent(() => onExited?.());
    useEffect(() => {
        if (wasMounted.current && !mounted)
            reportExited();
        wasMounted.current = mounted;
    }, [mounted]);
    if (!mounted)
        return null;
    const between = (start, end) => progress.interpolate({ inputRange: [0, 1], outputRange: [start, end] });
    const { opacity, scale, translateX, translateY } = from;
    const transform = [
        ...(translateX === undefined
            ? []
            : [{ translateX: between(translateX, 0) }]),
        ...(translateY === undefined
            ? []
            : [{ translateY: between(translateY, 0) }]),
        ...(scale === undefined ? [] : [{ scale: between(scale, 1) }]),
    ];
    return (_jsx(Animated.View, { ...props, ...outOfReach(!visible), style: [
            style,
            opacity !== undefined && { opacity: between(opacity, 1) },
            transform.length > 0 && { transform },
            !visible && { pointerEvents: "none" },
        ], children: content }));
};
