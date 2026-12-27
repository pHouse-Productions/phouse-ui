import { Animated, type TextStyle, type TransformsStyle, type ViewStyle } from "react-native";
import { type ThemeMotion } from "../tokens/motion.js";
export type MoveOptions = {
    duration?: keyof ThemeMotion["duration"];
    easing?: keyof ThemeMotion["easing"];
    /** Uses the theme's spring instead of a duration and a curve. */
    spring?: boolean;
    /**
     * Runs without JavaScript on a phone. Only opacity and transforms can. Turn it
     * off for a value that sets a size or a color.
     */
    native?: boolean;
    /** Set it for a value in pixels, so its spring stops in time. */
    pixels?: boolean;
};
/** Builds animations that move like the theme, or jump with reduced motion. */
export declare const useMove: () => (value: Animated.Value, toValue: number, { duration, easing, spring, native, pixels, }?: MoveOptions) => Animated.CompositeAnimation;
/**
 * Runs an animation to its end and returns a function that stops it.
 *
 * React Native Web also stops an animation when the last view that shows its value
 * detaches. Strict Mode detaches and attaches every new view once, but does not run
 * the effects of a parent that was already there again. So a view that mounts to
 * animate in would stay invisible. This starts the animation again from where it is.
 *
 * Something that keeps interrupting it wins after a few times. Then `jump` puts the
 * values at their end, so nothing stays halfway, and `onEnd` runs as usual.
 */
export declare const runAnimation: (create: () => Animated.CompositeAnimation, jump: () => void, onEnd?: () => void) => (() => void);
/**
 * A value that follows `active` between 0 and 1. It starts settled, and turns
 * around from wherever it is when `active` changes on the way.
 */
export declare const useToggleValue: (active: boolean, { duration, easing, spring, native }?: MoveOptions) => Animated.Value;
/** A browser's own transition, for a color or a small change on the web. */
export declare const useCssTransition: (properties: string, duration?: keyof ThemeMotion["duration"]) => ViewStyle & TextStyle;
/**
 * Makes a button give way while pressed. Put it after the button's own style,
 * and pass that style's `transform`, so a theme's own press effect stays.
 */
export declare const usePressScale: (pressed: boolean, transform: TransformsStyle["transform"]) => Animated.WithAnimatedValue<ViewStyle>;
