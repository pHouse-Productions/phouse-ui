import { type ClipboardAdapter } from "../platform/clipboard.js";
import { type ThemeProviderProps } from "./ThemeProvider.js";
export type UIProviderProps = ThemeProviderProps & {
    /**
     * How to copy text. A phone needs one, such as `expo-clipboard`. Without it, a
     * browser uses its own clipboard.
     */
    clipboard?: ClipboardAdapter;
};
/** The one wrapper an app needs: theme, safe areas, overlays, toasts and shortcuts. */
export declare const UIProvider: ({ children, clipboard, ...theme }: UIProviderProps) => import("react").JSX.Element;
