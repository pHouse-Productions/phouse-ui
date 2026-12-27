import type { AriaAttributes, KeyboardEvent as ReactKeyboardEvent } from "react";
import { type TextStyle, type ViewStyle } from "react-native";
export declare const isWeb: boolean;
export declare const isIos: boolean;
export type WebKeyEvent = ReactKeyboardEvent<HTMLElement>;
type WebOnlyProps = AriaAttributes & {
    id?: string;
    /** For roles React Native does not know. */
    role?: "listbox" | "gridcell";
    /** Takes the content out of reach of the keyboard and screen readers. */
    inert?: boolean;
    /** Ends up as `data-*` attributes. */
    dataSet?: Readonly<Record<string, string>>;
    /** For browser values React Native does not know. */
    autoComplete?: string;
    onKeyDown?: (event: WebKeyEvent) => void;
    onMouseEnter?: () => void;
    onMouseLeave?: () => void;
};
/** DOM-only props that React Native types omit and native views ignore. */
export declare const webProps: (props: WebOnlyProps) => object;
/** CSS that only exists in browsers, such as `position: sticky`. */
export declare const webStyle: (style: object) => ViewStyle & TextStyle;
/** Removes the browser's own ring where a component draws its own. */
export declare const noOutline: ViewStyle & TextStyle;
/**
 * The browser's window, or null on a phone. React Native names its global object
 * `window` too, so finding one does not mean there is a browser behind it.
 */
export declare const getBrowserWindow: () => Window | null;
/** The DOM element behind a React Native Web ref, or null on native. */
export declare const toElement: (node: unknown) => HTMLElement | null;
/**
 * True when React Native Web turned a key press into `onPress`. Controls that
 * already act on key down use it to act once.
 */
export declare const isKeyPress: (event: unknown) => boolean;
/**
 * Enter without Shift, for sending a message from a text area. False while an
 * input method is still composing, because Enter only picks a word then.
 */
export declare const isSendKey: ({ nativeEvent }: {
    nativeEvent: object;
}) => boolean;
export {};
