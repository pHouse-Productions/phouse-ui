"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState, } from "react";
import { Animated, View } from "react-native";
import { useMove } from "../platform/useMotion.js";
import { toElement } from "../platform/web.js";
const giveWay = { flexShrink: 1, minHeight: 0 };
const measure = (view, onHeight) => {
    const element = toElement(view);
    if (element)
        onHeight(element.offsetHeight);
    else
        view?.measure((_x, _y, _width, height) => onHeight(height));
};
/**
 * Glides to the new height when `step` changes and the content with it. At any
 * other time the content sets its own height.
 */
export const HeightTransition = ({ step, shrink = false, children, }) => {
    const move = useMove();
    const content = useRef(null);
    const lastStep = useRef(step);
    const lastHeight = useRef(null);
    const running = useRef(null);
    const [height] = useState(() => new Animated.Value(0));
    const [isMoving, setMoving] = useState(false);
    useLayoutEffect(() => {
        if (lastStep.current === step)
            return;
        lastStep.current = step;
        // A phone answers later, when this step or the whole view may be gone.
        let cancelled = false;
        measure(content.current, (next) => {
            if (cancelled)
                return;
            const from = lastHeight.current;
            lastHeight.current = next;
            if (from === null || from === next)
                return;
            // On the way already, it turns from where it is.
            if (running.current)
                running.current.stop();
            else
                height.setValue(from);
            setMoving(true);
            const animation = move(height, next, { native: false });
            running.current = animation;
            animation.start(({ finished }) => {
                if (!finished)
                    return;
                running.current = null;
                setMoving(false);
            });
        });
        return () => {
            cancelled = true;
        };
    }, [step, height, move]);
    useEffect(() => () => running.current?.stop(), []);
    return (_jsx(Animated.View, { style: [shrink && giveWay, isMoving && { height, overflow: "hidden" }], children: _jsx(View, { ref: content, style: shrink ? giveWay : { flexShrink: 0 }, onLayout: ({ nativeEvent }) => {
                lastHeight.current = nativeEvent.layout.height;
            }, children: children }) }));
};
