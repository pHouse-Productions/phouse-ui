import { type MarkdownConfig } from "../components/markdownConfig.js";
import { type ClipboardAdapter } from "../platform/clipboard.js";
import { type ThemeProviderProps } from "./ThemeProvider.js";
export type UIProviderProps = ThemeProviderProps & {
    /**
     * How to copy text. A phone needs one, such as `expo-clipboard`. Without it, a
     * browser uses its own clipboard.
     */
    clipboard?: ClipboardAdapter;
    /**
     * How every `MarkdownView` opens links and prepares its text, also in record details
     * and overlays. Its own props win.
     */
    markdown?: MarkdownConfig;
};
/** The one wrapper an app needs: theme, safe areas, overlays, toasts and shortcuts. */
export declare const UIProvider: ({ children, clipboard, markdown, ...theme }: UIProviderProps) => import("react").JSX.Element;
