"use client";
export const defaultMotion = {
    duration: { instant: 80, fast: 130, normal: 200, slow: 260 },
    easing: {
        standard: [0.2, 0, 0, 1],
        enter: [0.16, 1, 0.3, 1],
        exit: [0.4, 0, 1, 1],
    },
    spring: { stiffness: 420, damping: 38, mass: 1 },
    scale: { press: 0.97, popover: 0.96, dialog: 0.97 },
    distance: { slide: 8, toast: 16 },
};
/** A curve as CSS, for a web-only `transitionTimingFunction`. */
export const toCssEasing = (curve) => `cubic-bezier(${curve.join(", ")})`;
