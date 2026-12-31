import { type ReactNode } from "react";
import { type StyleProp, type ViewStyle } from "react-native";
type Box = {
    offset: number;
    width: number;
    content: number;
};
/** Which ends hide more content. */
export declare const getHiddenEnds: ({ offset, width, content }: Box) => {
    start: boolean;
    end: boolean;
};
/**
 * Follows a box that scrolls sideways, and fades the ends that have more. The
 * fade is a browser mask, so it fits any background. Phones cut content off. Give
 * `pinnedWidth` when a column stays at the start, so the fade begins after it.
 */
export declare const useScrollFade: (pinnedWidth?: number) => {
    /** Null until the box is on screen. */
    readonly width: number | null;
    readonly fadeStyle: (ViewStyle & import("react-native").TextStyle) | undefined;
    readonly scrollProps: {
        readonly horizontal: true;
        readonly scrollEventThrottle: 32;
        readonly onLayout: ({ nativeEvent: { layout }, }: {
            nativeEvent: {
                layout: {
                    width: number;
                };
            };
        }) => void;
        readonly onContentSizeChange: (content: number) => void;
        readonly onScroll: ({ nativeEvent: { contentOffset }, }: {
            nativeEvent: {
                contentOffset: {
                    x: number;
                };
            };
        }) => void;
    };
};
/** One line of chips that scrolls sideways when it runs out of room. */
export declare const ScrollRow: ({ children, style, contentStyle, }: {
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
    contentStyle?: StyleProp<ViewStyle>;
}) => import("react").JSX.Element;
export {};
