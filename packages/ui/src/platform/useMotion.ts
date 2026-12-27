import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  type TextStyle,
  type TransformsStyle,
  type ViewStyle,
} from "react-native";
import { useThemeContext } from "../theme/ThemeContext";
import { toCssEasing, type ThemeMotion } from "../tokens/motion";
import { useReducedMotion } from "./useReducedMotion";
import { isWeb, webStyle } from "./web";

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
export const useMove = () => {
  const { motion } = useThemeContext().theme;
  const reduced = useReducedMotion();
  return useCallback(
    (
      value: Animated.Value,
      toValue: number,
      {
        duration = "normal",
        easing = "standard",
        spring = false,
        native = true,
        pixels = false,
      }: MoveOptions = {},
    ): Animated.CompositeAnimation => {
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
    },
    [motion, reduced],
  );
};

/** Strict Mode interrupts once, or twice when a view waits for a measurement. */
const maxRestarts = 3;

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
export const runAnimation = (
  create: () => Animated.CompositeAnimation,
  jump: () => void,
  onEnd?: () => void,
): (() => void) => {
  let isStopped = false;
  let restarts = 0;
  let animation: Animated.CompositeAnimation | undefined;
  const start = () => {
    animation = create();
    animation.start(({ finished }) => {
      if (finished) onEnd?.();
      // Later, because the value is still detaching.
      else if (!isStopped)
        void Promise.resolve().then(() => {
          if (isStopped) return;
          if (restarts < maxRestarts) {
            restarts += 1;
            start();
          } else {
            jump();
            onEnd?.();
          }
        });
    });
  };
  start();
  return () => {
    isStopped = true;
    animation?.stop();
  };
};

/**
 * A value that follows `active` between 0 and 1. It starts settled, and turns
 * around from wherever it is when `active` changes on the way.
 */
export const useToggleValue = (
  active: boolean,
  { duration = "fast", easing, spring, native }: MoveOptions = {},
): Animated.Value => {
  const move = useMove();
  const goal = active ? 1 : 0;
  const [value] = useState(() => new Animated.Value(goal));
  const settledAt = useRef<number | null>(goal);
  useEffect(() => {
    if (settledAt.current === goal) return;
    settledAt.current = null;
    return runAnimation(
      () => move(value, goal, { duration, easing, spring, native }),
      () => value.setValue(goal),
      () => {
        settledAt.current = goal;
      },
    );
  }, [goal, value, move, duration, easing, spring, native]);
  return value;
};

/** A browser's own transition, for a color or a small change on the web. */
export const useCssTransition = (
  properties: string,
  duration: keyof ThemeMotion["duration"] = "fast",
): ViewStyle & TextStyle => {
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
export const usePressScale = (
  pressed: boolean,
  transform: TransformsStyle["transform"],
): Animated.WithAnimatedValue<ViewStyle> => {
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
