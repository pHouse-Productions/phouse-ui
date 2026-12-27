import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import {
  Animated,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { outOfReach } from "../platform/outOfReach";
import { useLastContent } from "../platform/useLastContent";
import { usePresence } from "../platform/usePresence";
import type { ThemeMotion } from "../tokens/motion";

/** Where something comes from, and goes back to. */
export type PresenceFrom = {
  opacity?: number;
  scale?: number;
  translateX?: number;
  translateY?: number;
};

export type PresenceProps = Omit<ViewProps, "children" | "style"> & {
  visible: boolean;
  /**
   * Content that goes away in the same moment stays on screen until its exit
   * ends. A function also gets `progress`, from 0 to 1, for a movement of your own.
   */
  children: ReactNode | ((progress: Animated.Value) => ReactNode);
  /** Defaults to a fade: `{ opacity: 0 }`. */
  from?: PresenceFrom;
  /** Set false to start in place when it is visible from the first render. */
  animateOnMount?: boolean;
  /** Enters with the theme's spring. */
  spring?: boolean;
  /** How long it takes to enter. Defaults to `normal`. */
  duration?: keyof ThemeMotion["duration"];
  /** Runs after it left and is gone. */
  onExited?: () => void;
  style?: StyleProp<ViewStyle>;
};

const fade: PresenceFrom = { opacity: 0 };

/** Shows and removes something with a movement each way. */
export const Presence = ({
  visible,
  children,
  from = fade,
  animateOnMount = true,
  spring,
  duration,
  onExited,
  style,
  ...props
}: PresenceProps) => {
  const { mounted, progress } = usePresence(visible, {
    appear: animateOnMount,
    enter: duration,
    spring,
  });
  const content = useLastContent(
    visible,
    typeof children === "function" ? children(progress) : children,
  );
  const wasMounted = useRef(mounted);
  const reportExited = useEffectEvent(() => onExited?.());
  useEffect(() => {
    if (wasMounted.current && !mounted) reportExited();
    wasMounted.current = mounted;
  }, [mounted]);
  if (!mounted) return null;

  const between = (start: number, end: number) =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [start, end] });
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
  return (
    <Animated.View
      {...props}
      {...outOfReach(!visible)}
      style={[
        style,
        opacity !== undefined && { opacity: between(opacity, 1) },
        transform.length > 0 && { transform },
        !visible && { pointerEvents: "none" },
      ]}
    >
      {content}
    </Animated.View>
  );
};
