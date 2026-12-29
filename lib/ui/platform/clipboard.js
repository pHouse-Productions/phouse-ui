"use client";
import { createContext, useContext } from "react";
import { Platform } from "react-native";
export const ClipboardContext = createContext(undefined);
/** Undefined on a phone, where even naming a missing `navigator` can throw. */
const getBrowserClipboard = () => Platform.OS === "web" &&
    typeof navigator !== "undefined" &&
    typeof navigator.clipboard?.writeText === "function"
    ? navigator.clipboard
    : undefined;
/**
 * Copies with the `clipboard` given to `UIProvider`, or else the browser's own.
 * `copyText` resolves to false, and never throws, where neither works: on a phone
 * without an adapter, on an insecure page, or without permission.
 */
export const useClipboard = () => {
    const adapter = useContext(ClipboardContext);
    return {
        /**
         * Whether a Copy button makes sense. A browser may still say no, which only
         * shows once someone tries.
         */
        canCopy: adapter !== undefined || Platform.OS === "web",
        copyText: async (text) => {
            const clipboard = adapter ?? getBrowserClipboard();
            if (!clipboard)
                return false;
            try {
                return (await clipboard.writeText(text)) !== false;
            }
            catch {
                return false;
            }
        },
    };
};
