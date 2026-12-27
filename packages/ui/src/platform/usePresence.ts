import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";
import { runAnimation, useMove, type MoveOptions } from "./useMotion";

export type PresenceOptions = Pick<MoveOptions, "spring" | "native"> & {
  /** Set false to start in place when it is there from the first render. */
  appear?: boolean;
  enter?: MoveOptions["duration"];
  exit?: MoveOptions["duration"];
  /** One curve both ways. By default it slows down to enter and speeds up to exit. */
  easing?: MoveOptions["easing"];
};

/**
 * Keeps something mounted until its exit ends. `progress` runs from 0, gone, to
 * 1, in place, and turns around when `visible` changes on the way.
 */
export const usePresence = (
  visible: boolean,
  {
    appear = true,
    enter = "normal",
    exit = "fast",
    easing,
    spring = false,
    native = true,
  }: PresenceOptions = {},
) => {
  const move = useMove();
  const [mounted, setMounted] = useState(visible);
  const [start] = useState(visible && !appear ? 1 : 0);
  const [progress] = useState(() => new Animated.Value(start));
  const settledAt = useRef<number | null>(start);
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    const goal = visible ? 1 : 0;
    if (settledAt.current === goal) return;
    settledAt.current = null;
    return runAnimation(
      () =>
        move(progress, goal, {
          duration: visible ? enter : exit,
          easing: easing ?? (visible ? "enter" : "exit"),
          // A spring would take its time to leave.
          spring: spring && visible,
          native,
        }),
      () => progress.setValue(goal),
      () => {
        settledAt.current = goal;
        if (!visible) setMounted(false);
      },
    );
  }, [visible, progress, move, enter, exit, easing, spring, native]);

  return { mounted, progress };
};
