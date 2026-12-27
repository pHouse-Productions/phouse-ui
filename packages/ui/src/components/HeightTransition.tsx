import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Animated, View, type ViewInstance } from "react-native";
import { runAnimation, useMove } from "../platform/useMotion";
import { toElement } from "../platform/web";

const giveWay = { flexShrink: 1, minHeight: 0 } as const;

const measure = (
  view: ViewInstance | null,
  onHeight: (height: number) => void,
) => {
  const element = toElement(view);
  if (element) onHeight(element.offsetHeight);
  else view?.measure((_x, _y, _width, height) => onHeight(height));
};

/**
 * Glides to the new height when `step` changes and the content with it. At any
 * other time the content sets its own height.
 */
export const HeightTransition = ({
  step,
  shrink = false,
  children,
}: {
  step: string | number | boolean;
  /** Lets the content give way in a frame with a limited height, to scroll. */
  shrink?: boolean;
  children: ReactNode;
}) => {
  const move = useMove();
  const content = useRef<ViewInstance>(null);
  const lastStep = useRef(step);
  const lastHeight = useRef<number | null>(null);
  const stopRunning = useRef<(() => void) | null>(null);
  const [height] = useState(() => new Animated.Value(0));
  const [isMoving, setMoving] = useState(false);

  useLayoutEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    // A phone answers later, when this step or the whole view may be gone.
    let cancelled = false;
    measure(content.current, (next) => {
      if (cancelled) return;
      const from = lastHeight.current;
      lastHeight.current = next;
      if (from === null || from === next) return;
      // On the way already, it turns from where it is.
      if (stopRunning.current) stopRunning.current();
      else height.setValue(from);
      setMoving(true);
      let hasEnded = false;
      const stop = runAnimation(
        () => move(height, next, { native: false }),
        () => height.setValue(next),
        () => {
          hasEnded = true;
          stopRunning.current = null;
          setMoving(false);
        },
      );
      // With reduced motion it has ended by now.
      if (!hasEnded) stopRunning.current = stop;
    });
    return () => {
      cancelled = true;
    };
  }, [step, height, move]);
  useEffect(
    () => () => {
      stopRunning.current?.();
      stopRunning.current = null;
      // A view that React only hid comes back, and must not keep a height halfway.
      setMoving(false);
    },
    [],
  );

  return (
    <Animated.View
      style={[shrink && giveWay, isMoving && { height, overflow: "hidden" }]}
    >
      <View
        ref={content}
        style={shrink ? giveWay : { flexShrink: 0 }}
        onLayout={({ nativeEvent }) => {
          lastHeight.current = nativeEvent.layout.height;
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
};
