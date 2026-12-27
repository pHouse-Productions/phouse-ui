"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, } from "react-native";
import { useThemeContext } from "../theme/ThemeContext.js";
import { toCssEasing } from "../tokens/motion.js";
import { useReducedMotion } from "./useReducedMotion.js";
import { isWeb, webStyle } from "./web.js";
/** Builds animations that move like the theme, or jump with reduced motion. */
export const useMove = () => {
    const { motion } = useThemeContext().theme;
    const reduced = useReducedMotion();
    return useCallback((value, toValue, { duration = "normal", easing = "standard", spring = false, native = true, pixels = false, } = {}) => {
        const useNativeDriver = native && !isWeb;
        if (spring && !reduced)
            return Animated.spring(value, {
                toValue,
                ...motion.spring,
                restDisplacementThreshold: pixels ? 0.4 : 0.002,
                restSpeedThreshold: pixels ? 4 : 0.02,
                useNativeDriver,
            });
        return Animated.timing(value, {
            toValue,
            duration: reduced ? 0 : motion.duration[duration],
            easing: Easing.bezier(...motion.easing[easing]),
            useNativeDriver,
        });
    }, [motion, reduced]);
};
/**
 * A value that follows `active` between 0 and 1. It starts settled, and turns
 * around from wherever it is when `active` changes on the way.
 */
export const useToggleValue = (active, { duration = "fast", easing, spring, native } = {}) => {
    const move = useMove();
    const goal = active ? 1 : 0;
    const [value] = useState(() => new Animated.Value(goal));
    const settledAt = useRef(goal);
    useEffect(() => {
        if (settledAt.current === goal)
            return;
        settledAt.current = null;
        const animation = move(value, goal, { duration, easing, spring, native });
        animation.start(({ finished }) => {
            if (finished)
                settledAt.current = goal;
        });
        return () => animation.stop();
    }, [goal, value, move, duration, easing, spring, native]);
    return value;
};
/** A browser's own transition, for a color or a small change on the web. */
export const useCssTransition = (properties, duration = "fast") => {
    const { motion } = useThemeContext().theme;
    const reduced = useReducedMotion();
    return webStyle({
        transitionProperty: properties,
        transitionDuration: `${reduced ? 0 : motion.duration[duration]}ms`,
        transitionTimingFunction: toCssEasing(motion.easing.standard),
    });
};
/**
 * Makes a button give way while pressed. Put it after the button's own style,
 * and pass that style's `transform`, so a theme's own press effect stays.
 */
export const usePressScale = (pressed, transform) => {
    const { press } = useThemeContext().theme.motion.scale;
    const transition = useCssTransition("transform", "instant");
    const value = useToggleValue(pressed && !isWeb, { duration: "instant" });
    const own = Array.isArray(transform) ? transform : [];
    if (isWeb)
        return {
            ...transition,
            ...(pressed && { transform: [...own, { scale: press }] }),
        };
    const scale = value.interpolate({
        inputRange: [0, 1],
        outputRange: [1, press],
    });
    return { transform: [...own, { scale }] };
};
