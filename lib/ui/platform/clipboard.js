"use client";
import { Platform } from "react-native";
/**
 * Whether trying to copy makes sense. A phone has no clipboard without a native module.
 * A browser may still say no, which only shows once someone tries.
 */
export const hasClipboard = () => Platform.OS === "web";
/**
 * Copies text in a browser. Resolves to false, and never throws, where there is
 * no clipboard: on a phone, on an insecure page, or without permission.
 */
export const copyText = async (text) => {
    try {
        if (Platform.OS !== "web" ||
            typeof navigator === "undefined" ||
            typeof navigator.clipboard?.writeText !== "function")
            return false;
        await navigator.clipboard.writeText(text);
        return true;
    }
    catch {
        return false;
    }
};
