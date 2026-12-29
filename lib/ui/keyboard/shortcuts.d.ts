import { type ReactNode } from "react";
export type KeyboardShortcutOptions = {
    /** Set false to pause it. Defaults to true. */
    enabled?: boolean;
    /** Also works while someone types in a field. For chords such as "mod+k". */
    allowInInputs?: boolean;
    /** Also works while a dialog, menu or picker is open. */
    allowInOverlays?: boolean;
    /** Runs again and again while the key is held, such as "j" in a list. */
    allowRepeat?: boolean;
};
/**
 * Runs the shortcuts of everything inside it. `UIProvider` already has one. Inside
 * another provider it joins that one, so no key press counts twice.
 */
export declare const ShortcutProvider: ({ children }: {
    children: ReactNode;
}) => import("react").JSX.Element;
/**
 * Runs `onPress` for a key such as "c", "/" or "Escape", or a chord such as "mod+k",
 * where `mod` is Cmd on a Mac and Ctrl elsewhere. When two use the same key, the one
 * added last runs. Does nothing on iOS and Android.
 */
export declare const useKeyboardShortcut: (shortcut: string | readonly string[], onPress: () => void, { enabled, allowInInputs, allowInOverlays, allowRepeat, }?: KeyboardShortcutOptions) => void;
