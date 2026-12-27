import { type RefObject } from "react";
import type { LayoutChangeEvent } from "react-native";
/**
 * The height a text area needs for its text. A browser has to be asked, and answers
 * before it paints, so nothing jumps. Null on a phone, which sizes the field itself.
 */
export declare const useAutoGrow: ({ inputRef, enabled, text, lineHeight, }: {
    inputRef: RefObject<unknown>;
    enabled: boolean;
    text: string;
    lineHeight: number;
}) => {
    height: number | null;
    /** For the frame. A new width breaks the lines in other places. */
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => void;
};
