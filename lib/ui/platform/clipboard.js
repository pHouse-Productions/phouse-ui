"use client";
import { Platform } from "react-native";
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
