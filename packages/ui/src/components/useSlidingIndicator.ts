import { useLayoutEffect, useRef, useState } from "react";
import { Animated, type LayoutRectangle } from "react-native";
import { runAnimation, useMove } from "../platform/useMotion";

const isSame = (a: LayoutRectangle | undefined, b: LayoutRectangle) =>
  a !== undefined &&
  a.x === b.x &&
  a.y === b.y &&
  a.width === b.width &&
  a.height === b.height;

/**
 * Slides a mark to the selected item. It is placed at once on first layout and
 * when only the sizes change, such as in a window that gets narrower.
 */
export const useSlidingIndicator = <Value extends string>(
  values: readonly Value[],
  value: Value,
) => {
  const move = useMove();
  const [layouts, setLayouts] = useState<Record<string, LayoutRectangle>>({});
  const [left] = useState(() => new Animated.Value(0));
  const [width] = useState(() => new Animated.Value(0));
  const placedAt = useRef<Value | null>(null);
  const isMoving = useRef(false);
  const target = layouts[value];
  const x = target?.x;
  const targetWidth = target?.width;

  useLayoutEffect(() => {
    if (x === undefined || targetWidth === undefined) return;
    const slides =
      placedAt.current !== null &&
      (placedAt.current !== value || isMoving.current);
    placedAt.current = value;
    if (!slides) {
      left.setValue(x);
      width.setValue(targetWidth);
      return;
    }
    isMoving.current = true;
    const options = { spring: true, native: false, pixels: true };
    return runAnimation(
      () =>
        Animated.parallel([
          move(left, x, options),
          move(width, targetWidth, options),
        ]),
      () => {
        left.setValue(x);
        width.setValue(targetWidth);
      },
      () => {
        isMoving.current = false;
      },
    );
  }, [value, x, targetWidth, move, left, width]);

  const lastX = Math.max(0, ...values.map((item) => layouts[item]?.x ?? 0));
  return {
    /** Null until the selected item reports its place. */
    frame: target && {
      // A springy theme must not throw the mark past the ends.
      left:
        lastX === 0
          ? left
          : left.interpolate({
              inputRange: [0, lastX],
              outputRange: [0, lastX],
              extrapolate: "clamp",
            }),
      width,
    },
    top: target?.y,
    height: target?.height,
    onItemLayout: (item: Value, layout: LayoutRectangle) =>
      setLayouts((current) =>
        isSame(current[item], layout)
          ? current
          : { ...current, [item]: layout },
      ),
  };
};
