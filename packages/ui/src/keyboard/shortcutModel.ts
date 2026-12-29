import { getBrowserWindow } from "../platform/web";

const modifierNames = ["ctrl", "meta", "alt", "shift"] as const;
type Modifier = (typeof modifierNames)[number];

export type Shortcut = {
  /** Lowercase, as in `KeyboardEvent.key`. */
  key: string;
  modifiers: readonly Modifier[];
};

type KeyPress = Pick<
  KeyboardEvent,
  "key" | "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey"
>;

/** Macs, and iPads with a keyboard, use Cmd where others use Ctrl. */
export const isApplePlatform = (): boolean =>
  /Mac|iPhone|iPad|iPod/.test(getBrowserWindow()?.navigator.platform ?? "");

const modifierAliases: Readonly<Record<string, Modifier>> = {
  ctrl: "ctrl",
  control: "ctrl",
  cmd: "meta",
  meta: "meta",
  alt: "alt",
  option: "alt",
  shift: "shift",
};
const keyAliases: Readonly<Record<string, string>> = {
  esc: "escape",
  space: " ",
};

/** Reads "mod+k", "shift+Enter" or "?". `mod` is Cmd on a Mac and Ctrl elsewhere. */
export const parseShortcut = (text: string, apple: boolean): Shortcut => {
  const clean = text.trim().toLowerCase();
  // "mod++" is the plus key itself.
  const key = clean.endsWith("+") ? "+" : (clean.split("+").at(-1) ?? "");
  const names = clean.slice(0, clean.length - key.length).split("+");
  const found = names.map((name) =>
    name === "mod" ? (apple ? "meta" : "ctrl") : modifierAliases[name],
  );
  return {
    key: keyAliases[key] ?? key,
    modifiers: modifierNames.filter((name) => found.includes(name)),
  };
};

export const matchesShortcut = (
  { key, modifiers }: Shortcut,
  event: KeyPress,
): boolean => {
  // Browsers send a key press without a key when they fill in a form.
  if (typeof event.key !== "string" || !event.key) return false;
  const pressed = event.key.toLowerCase();
  const isChord = event.ctrlKey || event.metaKey || event.altKey;
  // Alt and other alphabets change the letter, but not which key it is.
  const isSameKey =
    pressed === key ||
    (isChord &&
      /^[a-z]$/.test(key) &&
      !/^[a-z]$/.test(pressed) &&
      event.code === `Key${key.toUpperCase()}`);
  // Some layouts need Shift to type a sign such as "?" at all.
  const isSign = key.length === 1 && !/[a-z0-9 ]/.test(key);
  return (
    isSameKey &&
    event.ctrlKey === modifiers.includes("ctrl") &&
    event.metaKey === modifiers.includes("meta") &&
    event.altKey === modifiers.includes("alt") &&
    (event.shiftKey === modifiers.includes("shift") ||
      (isSign && event.shiftKey))
  );
};

const appleLabels = { ctrl: "⌃", meta: "⌘", alt: "⌥", shift: "⇧" } as const;
const otherLabels = {
  ctrl: "Ctrl",
  meta: "Win",
  alt: "Alt",
  shift: "Shift",
} as const;
const keyLabels: Readonly<Record<string, string>> = {
  " ": "Space",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
  arrowup: "↑",
  escape: "Esc",
};

/** What is printed on each key, such as ["⌘", "K"] or ["Ctrl", "K"]. */
export const getKeyLabels = (text: string, apple: boolean): string[] => {
  const { key, modifiers } = parseShortcut(text, apple);
  const labels = apple ? appleLabels : otherLabels;
  return [
    ...modifiers.map((name) => labels[name]),
    keyLabels[key] ?? key.charAt(0).toUpperCase() + key.slice(1),
  ];
};
