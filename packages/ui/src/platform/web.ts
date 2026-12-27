import type {
  AriaAttributes,
  KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Platform, type TextStyle, type ViewStyle } from "react-native";

export const isWeb = Platform.OS === "web";
export const isIos = Platform.OS === "ios";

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
export const webProps = (props: WebOnlyProps): object => (isWeb ? props : {});

/** CSS that only exists in browsers, such as `position: sticky`. */
export const webStyle = (style: object): ViewStyle & TextStyle =>
  isWeb ? (style as ViewStyle & TextStyle) : {};

/** Removes the browser's own ring where a component draws its own. */
export const noOutline = webStyle({ outlineStyle: "none" });

/**
 * The browser's window, or null on a phone. React Native names its global object
 * `window` too, so finding one does not mean there is a browser behind it.
 */
export const getBrowserWindow = (): Window | null =>
  Platform.OS === "web" && typeof window !== "undefined" ? window : null;

/** The DOM element behind a React Native Web ref, or null on native. */
export const toElement = (node: unknown): HTMLElement | null =>
  Platform.OS === "web" &&
  typeof HTMLElement !== "undefined" &&
  node instanceof HTMLElement
    ? node
    : null;

/**
 * True when React Native Web turned a key press into `onPress`. Controls that
 * already act on key down use it to act once.
 */
export const isKeyPress = (event: unknown): boolean =>
  isWeb &&
  typeof event === "object" &&
  event !== null &&
  "type" in event &&
  event.type === "keyup";

/**
 * Enter without Shift, for sending a message from a text area. False while an
 * input method is still composing, because Enter only picks a word then.
 */
export const isSendKey = ({ nativeEvent }: { nativeEvent: object }): boolean =>
  Platform.OS === "web" &&
  typeof KeyboardEvent !== "undefined" &&
  nativeEvent instanceof KeyboardEvent &&
  nativeEvent.key === "Enter" &&
  !nativeEvent.shiftKey &&
  !nativeEvent.isComposing;
