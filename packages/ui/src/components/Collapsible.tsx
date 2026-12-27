import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Animated, type ViewInstance } from "react-native";
import { outOfReach } from "../platform/outOfReach";
import { useLastContent } from "../platform/useLastContent";
import { runAnimation, useMove } from "../platform/useMotion";
import { toElement } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { useTheme } from "../theme/ThemeProvider";

export type CollapsibleProps = SlotProps<"Collapsible"> & {
  open: boolean;
  /**
   * Content that goes away in the same moment, such as an error that is fixed,
   * stays on screen until it is closed.
   */
  children: ReactNode;
  /**
   * The `gap` of the parent. The space beside closed content closes with it, so
   * nothing jumps at the end.
   */
  gap?: number;
  /** Moves the content down a little as it opens. */
  slide?: boolean;
  /** Opens with a movement when it is open from the first render. */
  animateOnMount?: boolean;
  /** Removes the content once it is closed. Its own state is lost then. */
  unmountOnCollapse?: boolean;
  /** Runs when it is fully open or fully closed. */
  onSettled?: (open: boolean) => void;
  id?: string;
  testID?: string;
};

/** Starts anyway when a phone never reports a size, as inside a hidden tab. */
const measureTimeout = 100;

/**
 * Opens and closes content of any height. Once open it has no fixed height, so
 * content that grows is never cut off.
 */
export const Collapsible = ({
  open,
  children,
  gap = 0,
  slide = false,
  animateOnMount = false,
  unmountOnCollapse = false,
  onSettled,
  id,
  testID,
  styles: slotStyles,
  style,
}: CollapsibleProps) => {
  const slot = useSlots("Collapsible", slotStyles);
  const { motion } = useTheme();
  const move = useMove();
  const startsOpen = open && !animateOnMount;
  const [progress] = useState(() => new Animated.Value(startsOpen ? 1 : 0));
  const [size] = useState(() => new Animated.Value(0));
  const [state, setState] = useState({ open, settled: open === startsOpen });
  // Unsettled in the same render, so a quick second press never jumps.
  if (state.open !== open) setState({ open, settled: false });
  const settled = state.open === open && state.settled;

  const contentRef = useRef<ViewInstance>(null);
  const isMeasured = useRef(false);
  const waiting = useRef<(() => void) | null>(null);
  const content = useLastContent(open, children);
  const reportSettled = useEffectEvent(() => onSettled?.(open));

  // Before the browser paints, so the first frame already has the right height.
  useLayoutEffect(() => {
    if (settled) return;
    let stop: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      waiting.current = null;
      clearTimeout(timer);
      stop = runAnimation(
        () => move(progress, open ? 1 : 0, { native: false }),
        () => progress.setValue(open ? 1 : 0),
        () => {
          setState({ open, settled: true });
          reportSettled();
        },
      );
    };
    const element = toElement(contentRef.current);
    if (element) size.setValue(element.offsetHeight);
    if (element || isMeasured.current) start();
    else {
      waiting.current = start;
      timer = setTimeout(start, measureTimeout);
    }
    return () => {
      waiting.current = null;
      clearTimeout(timer);
      stop?.();
    };
  }, [open, settled, move, progress, size]);

  if (!open && settled && unmountOnCollapse) return null;

  const isOpen = open && settled;
  const between = (from: number, to: number) =>
    progress.interpolate({
      inputRange: [0, 1],
      outputRange: [from, to],
      // A bouncy curve may open too far, but never closes below nothing.
      extrapolateLeft: "clamp",
    });
  return (
    <Animated.View
      {...outOfReach(!open)}
      id={id}
      testID={testID}
      style={[
        slot("root", { alignSelf: "stretch" }, style),
        !isOpen && {
          height: settled ? 0 : Animated.multiply(between(0, 1), size),
          overflow: "hidden",
        },
        !isOpen &&
          gap !== 0 && { marginTop: settled ? -gap : between(-gap, 0) },
        !open && { pointerEvents: "none" },
      ]}
    >
      <Animated.View
        ref={contentRef}
        onLayout={({ nativeEvent }) => {
          isMeasured.current = true;
          size.setValue(nativeEvent.layout.height);
          waiting.current?.();
        }}
        style={[
          slot("content", { flexShrink: 0 }),
          !isOpen && {
            opacity: between(0, 1),
            ...(slide && {
              transform: [{ translateY: between(-motion.distance.slide, 0) }],
            }),
          },
        ]}
      >
        {content}
      </Animated.View>
    </Animated.View>
  );
};
