"use client";
import { Platform } from "react-native";
export const isWeb = Platform.OS === "web";
export const isIos = Platform.OS === "ios";
/** DOM-only props that React Native types omit and native views ignore. */
export const webProps = (props) => (isWeb ? props : {});
/** CSS that only exists in browsers, such as `position: sticky`. */
export const webStyle = (style) => isWeb ? style : {};
/** Removes the browser's own ring where a component draws its own. */
export const noOutline = webStyle({ outlineStyle: "none" });
/**
 * The browser's window, or null on a phone. React Native names its global object
 * `window` too, so finding one does not mean there is a browser behind it.
 */
export const getBrowserWindow = () => Platform.OS === "web" && typeof window !== "undefined" ? window : null;
/** The DOM element behind a React Native Web ref, or null on native. */
export const toElement = (node) => Platform.OS === "web" &&
    typeof HTMLElement !== "undefined" &&
    node instanceof HTMLElement
    ? node
    : null;
/**
 * True when React Native Web turned a key press into `onPress`. Controls that
 * already act on key down use it to act once.
 */
export const isKeyPress = (event) => isWeb &&
    typeof event === "object" &&
    event !== null &&
    "type" in event &&
    event.type === "keyup";
/**
 * Enter without Shift, for sending a message from a text area. False while an
 * input method is still composing, because Enter only picks a word then.
 */
export const isSendKey = ({ nativeEvent }) => Platform.OS === "web" &&
    typeof KeyboardEvent !== "undefined" &&
    nativeEvent instanceof KeyboardEvent &&
    nativeEvent.key === "Enter" &&
    !nativeEvent.shiftKey &&
    !nativeEvent.isComposing;
