/** Your own clipboard, such as `expo-clipboard` on a phone. */
export type ClipboardAdapter = {
    /**
     * Copies the text. Return false or reject when it did not work.
     * `Clipboard.setStringAsync` from `expo-clipboard` fits as it is.
     */
    writeText: (text: string) => void | boolean | Promise<void | boolean>;
};
export declare const ClipboardContext: import("react").Context<ClipboardAdapter | undefined>;
/**
 * Copies with the `clipboard` given to `UIProvider`, or else the browser's own.
 * `copyText` resolves to false, and never throws, where neither works: on a phone
 * without an adapter, on an insecure page, or without permission.
 */
export declare const useClipboard: () => {
    /**
     * Whether a Copy button makes sense. A browser may still say no, which only
     * shows once someone tries.
     */
    canCopy: boolean;
    copyText: (text: string) => Promise<boolean>;
};
