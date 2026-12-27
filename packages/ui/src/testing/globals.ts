import { Platform } from "react-native";
import { afterEach, vi } from "vitest";

const { OS } = Platform;
afterEach(() => {
  Platform.OS = OS;
  vi.unstubAllGlobals();
});

/** Names Hermes does not have. Even mentioning a missing one throws there. */
export const hermesMissing = [
  "HTMLElement",
  "HTMLInputElement",
  "DOMException",
  "File",
  "FileList",
  "URL",
  "navigator",
  "ClipboardEvent",
  "DragEvent",
] as const;

/** Takes globals away, as on a phone. They come back after the test. */
export const removeGlobals = (...names: readonly string[]) => {
  for (const name of names) {
    vi.stubGlobal(name, undefined);
    Reflect.deleteProperty(globalThis, name);
  }
};
export const restoreGlobals = () => vi.unstubAllGlobals();
