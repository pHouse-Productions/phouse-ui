import { createContext, useContext } from "react";
import { Platform } from "react-native";

/** Your own clipboard, such as `expo-clipboard` on a phone. */
export type ClipboardAdapter = {
  /**
   * Copies the text. Return false or reject when it did not work.
   * `Clipboard.setStringAsync` from `expo-clipboard` fits as it is.
   */
  writeText: (text: string) => void | boolean | Promise<void | boolean>;
};

export const ClipboardContext = createContext<ClipboardAdapter | undefined>(
  undefined,
);

/** Undefined on a phone, where even naming a missing `navigator` can throw. */
const getBrowserClipboard = (): ClipboardAdapter | undefined =>
  Platform.OS === "web" &&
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
    copyText: async (text: string): Promise<boolean> => {
      const clipboard = adapter ?? getBrowserClipboard();
      if (!clipboard) return false;
      try {
        return (await clipboard.writeText(text)) !== false;
      } catch {
        return false;
      }
    },
  };
};
