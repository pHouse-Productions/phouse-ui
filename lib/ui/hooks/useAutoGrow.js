"use client";
import { useEffectEvent, useLayoutEffect, useRef, useState, } from "react";
import { toElement } from "../platform/web.js";
/**
 * The height a text area needs for its text. A browser has to be asked, and answers
 * before it paints, so nothing jumps. Null on a phone, which sizes the field itself.
 */
export const useAutoGrow = ({ inputRef, enabled, text, lineHeight, }) => {
    const [height, setHeight] = useState(null);
    const measuredWidth = useRef(null);
    const measure = () => {
        const field = toElement(inputRef.current);
        // A hidden field has no width, and every letter would get its own line.
        if (!enabled || !field || field.offsetWidth === 0)
            return;
        const frame = field.parentElement;
        const before = [frame?.style.height ?? "", field.style.height];
        // The frame keeps its height meanwhile, or the page could scroll.
        if (frame)
            frame.style.height = `${frame.offsetHeight}px`;
        field.style.height = "0px";
        const needed = field.scrollHeight;
        field.style.height = before[1];
        if (frame)
            frame.style.height = before[0];
        setHeight(needed);
    };
    const measureText = useEffectEvent(measure);
    useLayoutEffect(() => measureText(), [enabled, text, lineHeight]);
    return {
        height: enabled ? height : null,
        /** For the frame. A new width breaks the lines in other places. */
        onLayout: ({ nativeEvent }) => {
            const { width } = nativeEvent.layout;
            if (width === measuredWidth.current)
                return;
            measuredWidth.current = width;
            measure();
        },
    };
};
