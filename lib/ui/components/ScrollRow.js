"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { useRef, useState } from "react";
import { ScrollView } from "react-native";
import { webStyle } from "../platform/web.js";
const slack = 2;
const fadeWidth = 24;
/** Which ends hide more content. */
export const getHiddenEnds = ({ offset, width, content }) => ({
    start: width > 0 && offset > slack,
    end: width > 0 && content - width - offset > slack,
});
/**
 * Follows a box that scrolls sideways, and fades the ends that have more. The
 * fade is a browser mask, so it fits any background. Phones cut content off. Give
 * `pinnedWidth` when a column stays at the start, so the fade begins after it.
 */
export const useScrollFade = (pinnedWidth = 0) => {
    const box = useRef({ offset: 0, width: 0, content: 0 });
    const [ends, setEnds] = useState({ start: false, end: false });
    const [width, setWidth] = useState(null);
    const measure = (change) => {
        box.current = { ...box.current, ...change };
        const next = getHiddenEnds(box.current);
        setEnds((current) => current.start === next.start && current.end === next.end ? current : next);
    };
    const startColor = ends.start ? "transparent" : "#000";
    const start = pinnedWidth > 0
        ? `#000 ${pinnedWidth}px, ${startColor} ${pinnedWidth}px`
        : startColor;
    const mask = `linear-gradient(to right, ${start}, #000 ${pinnedWidth + fadeWidth}px, #000 calc(100% - ${fadeWidth}px), ${ends.end ? "transparent" : "#000"})`;
    return {
        /** Null until the box is on screen. */
        width,
        fadeStyle: ends.start || ends.end
            ? webStyle({ maskImage: mask, WebkitMaskImage: mask })
            : undefined,
        scrollProps: {
            horizontal: true,
            scrollEventThrottle: 32,
            onLayout: ({ nativeEvent: { layout }, }) => {
                setWidth(layout.width);
                measure({ width: layout.width });
            },
            onContentSizeChange: (content) => measure({ content }),
            onScroll: ({ nativeEvent: { contentOffset }, }) => measure({ offset: contentOffset.x }),
        },
    };
};
/** One line of chips that scrolls sideways when it runs out of room. */
export const ScrollRow = ({ children, style, contentStyle, }) => {
    const { fadeStyle, scrollProps } = useScrollFade();
    return (_jsx(ScrollView, { ...scrollProps, showsHorizontalScrollIndicator: false, keyboardShouldPersistTaps: "handled", style: [styles.scroll, fadeStyle, style], contentContainerStyle: contentStyle, children: children }));
};
const styles = { scroll: { flexGrow: 0, flexShrink: 1 } };
