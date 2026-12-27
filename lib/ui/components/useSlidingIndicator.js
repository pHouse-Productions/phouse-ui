"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { Animated } from "react-native";
import { useMove } from "../platform/useMotion.js";
const isSame = (a, b) => a !== undefined &&
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height;
/**
 * Slides a mark to the selected item. It is placed at once on first layout and
 * when only the sizes change, such as in a window that gets narrower.
 */
export const useSlidingIndicator = (values, value) => {
    const move = useMove();
    const [layouts, setLayouts] = useState({});
    const [left] = useState(() => new Animated.Value(0));
    const [width] = useState(() => new Animated.Value(0));
    const placedAt = useRef(null);
    const isMoving = useRef(false);
    const target = layouts[value];
    const x = target?.x;
    const targetWidth = target?.width;
    useLayoutEffect(() => {
        if (x === undefined || targetWidth === undefined)
            return;
        const slides = placedAt.current !== null &&
            (placedAt.current !== value || isMoving.current);
        placedAt.current = value;
        if (!slides) {
            left.setValue(x);
            width.setValue(targetWidth);
            return;
        }
        isMoving.current = true;
        const options = { spring: true, native: false, pixels: true };
        const animation = Animated.parallel([
            move(left, x, options),
            move(width, targetWidth, options),
        ]);
        animation.start(({ finished }) => {
            if (finished)
                isMoving.current = false;
        });
        return () => animation.stop();
    }, [value, x, targetWidth, move, left, width]);
    const lastX = Math.max(0, ...values.map((item) => layouts[item]?.x ?? 0));
    return {
        /** Null until the selected item reports its place. */
        frame: target && {
            // A springy theme must not throw the mark past the ends.
            left: lastX === 0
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
        onItemLayout: (item, layout) => setLayouts((current) => isSame(current[item], layout)
            ? current
            : { ...current, [item]: layout }),
    };
};
