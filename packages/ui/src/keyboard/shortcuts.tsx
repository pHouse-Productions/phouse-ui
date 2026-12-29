import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useState,
  type ReactNode,
} from "react";
import { hasOpenLayer } from "../platform/useDismissLayer";
import { getBrowserWindow, toElement } from "../platform/web";
import {
  isApplePlatform,
  matchesShortcut,
  parseShortcut,
  type Shortcut,
} from "./shortcutModel";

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

type Entry = Required<Omit<KeyboardShortcutOptions, "enabled">> & {
  shortcuts: readonly Shortcut[];
  run: () => void;
};

const ShortcutContext = createContext<Entry[] | null>(null);

const buttonLikeInputs =
  /^(button|checkbox|color|file|image|radio|range|reset|submit)$/;

/** True where a key press types or picks something. */
const isTextField = (target: EventTarget | undefined): boolean => {
  const element = toElement(target);
  if (!element) return false;
  if (element.tagName === "INPUT")
    return !buttonLikeInputs.test((element as HTMLInputElement).type);
  return (
    element.tagName === "TEXTAREA" ||
    element.tagName === "SELECT" ||
    element.isContentEditable
  );
};

const handleKey = (
  entries: readonly Entry[],
  event: KeyboardEvent,
  isInField: boolean,
) => {
  if (event.defaultPrevented || event.isComposing) return;
  const isBehindOverlay = hasOpenLayer();
  const entry = entries.findLast(
    ({ shortcuts, allowInInputs, allowInOverlays }) =>
      (allowInInputs || !isInField) &&
      (allowInOverlays || !isBehindOverlay) &&
      shortcuts.some((shortcut) => matchesShortcut(shortcut, event)),
  );
  if (!entry) return;
  // Also for a held key, or the browser would run its own shortcut.
  event.preventDefault();
  if (!event.repeat || entry.allowRepeat) entry.run();
};

/**
 * Runs the shortcuts of everything inside it. `UIProvider` already has one. Inside
 * another provider it joins that one, so no key press counts twice.
 */
export const ShortcutProvider = ({ children }: { children: ReactNode }) => {
  const outer = useContext(ShortcutContext);
  const [entries] = useState<Entry[]>(() => []);
  const isOutermost = outer === null;
  useEffect(() => {
    const page = getBrowserWindow()?.document;
    if (!isOutermost || !page) return;
    const listen = (capture: boolean) => {
      const onKeyDown = (event: KeyboardEvent) => {
        // React Native Web's text fields keep their key presses to themselves, so
        // those are caught on the way in. Elsewhere, the focused control goes first.
        const isInField = isTextField(event.composedPath()[0]);
        if (isInField === capture) handleKey(entries, event, isInField);
      };
      page.addEventListener("keydown", onKeyDown, capture);
      return () => page.removeEventListener("keydown", onKeyDown, capture);
    };
    const stops = [listen(true), listen(false)];
    return () => stops.forEach((stop) => stop());
  }, [entries, isOutermost]);
  return <ShortcutContext value={outer ?? entries}>{children}</ShortcutContext>;
};

/**
 * Runs `onPress` for a key such as "c", "/" or "Escape", or a chord such as "mod+k",
 * where `mod` is Cmd on a Mac and Ctrl elsewhere. When two use the same key, the one
 * added last runs. Does nothing on iOS and Android.
 */
export const useKeyboardShortcut = (
  shortcut: string | readonly string[],
  onPress: () => void,
  {
    enabled = true,
    allowInInputs = false,
    allowInOverlays = false,
    allowRepeat = false,
  }: KeyboardShortcutOptions = {},
) => {
  const entries = useContext(ShortcutContext);
  if (!entries)
    throw new Error("useKeyboardShortcut must run inside <UIProvider>.");
  const run = useEffectEvent(onPress);
  const names = typeof shortcut === "string" ? [shortcut] : shortcut;
  // A new array with the same keys is no change.
  const key = names.join("\n");
  useEffect(() => {
    if (!enabled || !getBrowserWindow()) return;
    const apple = isApplePlatform();
    const entry: Entry = {
      shortcuts: key.split("\n").map((name) => parseShortcut(name, apple)),
      allowInInputs,
      allowInOverlays,
      allowRepeat,
      run: () => run(),
    };
    entries.push(entry);
    return () => {
      entries.splice(entries.indexOf(entry), 1);
    };
  }, [entries, key, enabled, allowInInputs, allowInOverlays, allowRepeat]);
};
