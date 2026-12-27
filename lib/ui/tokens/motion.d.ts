/** The four numbers of a CSS `cubic-bezier`. They also work in React Native. */
export type MotionCurve = readonly [
    x1: number,
    y1: number,
    x2: number,
    y2: number
];
/** How a theme moves. Durations are milliseconds and distances are pixels. */
export type ThemeMotion = Readonly<{
    duration: Readonly<{
        /** Answers to a press, such as a button that gives way. */
        instant: number;
        /** Things that leave, and small marks. */
        fast: number;
        /** Things that arrive, open or close. */
        normal: number;
        /** Large panels that cross the screen. */
        slow: number;
    }>;
    easing: Readonly<{
        standard: MotionCurve;
        enter: MotionCurve;
        exit: MotionCurve;
    }>;
    /** For parts that slide between two places. Less damping bounces more. */
    spring: Readonly<{
        stiffness: number;
        damping: number;
        mass: number;
    }>;
    /** The size something starts from, or shrinks to while pressed. */
    scale: Readonly<{
        press: number;
        popover: number;
        dialog: number;
    }>;
    distance: Readonly<{
        /** How far content moves as it fades in. */
        slide: number;
        toast: number;
    }>;
}>;
/** Any part of any group. */
export type MotionOverrides = Readonly<{
    [Group in keyof ThemeMotion]?: Partial<ThemeMotion[Group]>;
}>;
export declare const defaultMotion: ThemeMotion;
/** A curve as CSS, for a web-only `transitionTimingFunction`. */
export declare const toCssEasing: (curve: MotionCurve) => string;
