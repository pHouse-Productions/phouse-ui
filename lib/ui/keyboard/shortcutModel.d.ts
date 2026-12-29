declare const modifierNames: readonly ["ctrl", "meta", "alt", "shift"];
type Modifier = (typeof modifierNames)[number];
export type Shortcut = {
    /** Lowercase, as in `KeyboardEvent.key`. */
    key: string;
    modifiers: readonly Modifier[];
};
type KeyPress = Pick<KeyboardEvent, "key" | "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">;
/** Macs, and iPads with a keyboard, use Cmd where others use Ctrl. */
export declare const isApplePlatform: () => boolean;
/** Reads "mod+k", "shift+Enter" or "?". `mod` is Cmd on a Mac and Ctrl elsewhere. */
export declare const parseShortcut: (text: string, apple: boolean) => Shortcut;
export declare const matchesShortcut: ({ key, modifiers }: Shortcut, event: KeyPress) => boolean;
/** What is printed on each key, such as ["⌘", "K"] or ["Ctrl", "K"]. */
export declare const getKeyLabels: (text: string, apple: boolean) => string[];
export {};
