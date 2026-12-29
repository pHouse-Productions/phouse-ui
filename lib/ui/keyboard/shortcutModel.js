"use client";
import { getBrowserWindow } from "../platform/web.js";
const modifierNames = ["ctrl", "meta", "alt", "shift"];
/** Macs, and iPads with a keyboard, use Cmd where others use Ctrl. */
export const isApplePlatform = () => /Mac|iPhone|iPad|iPod/.test(getBrowserWindow()?.navigator.platform ?? "");
const modifierAliases = {
    ctrl: "ctrl",
    control: "ctrl",
    cmd: "meta",
    meta: "meta",
    alt: "alt",
    option: "alt",
    shift: "shift",
};
const keyAliases = {
    esc: "escape",
    space: " ",
};
/** Reads "mod+k", "shift+Enter" or "?". `mod` is Cmd on a Mac and Ctrl elsewhere. */
export const parseShortcut = (text, apple) => {
    const clean = text.trim().toLowerCase();
    // "mod++" is the plus key itself.
    const key = clean.endsWith("+") ? "+" : (clean.split("+").at(-1) ?? "");
    const names = clean.slice(0, clean.length - key.length).split("+");
    const found = names.map((name) => name === "mod" ? (apple ? "meta" : "ctrl") : modifierAliases[name]);
    return {
        key: keyAliases[key] ?? key,
        modifiers: modifierNames.filter((name) => found.includes(name)),
    };
};
export const matchesShortcut = ({ key, modifiers }, event) => {
    // Browsers send a key press without a key when they fill in a form.
    if (typeof event.key !== "string" || !event.key)
        return false;
    const pressed = event.key.toLowerCase();
    const isChord = event.ctrlKey || event.metaKey || event.altKey;
    // Alt and other alphabets change the letter, but not which key it is.
    const isSameKey = pressed === key ||
        (isChord &&
            /^[a-z]$/.test(key) &&
            !/^[a-z]$/.test(pressed) &&
            event.code === `Key${key.toUpperCase()}`);
    // Some layouts need Shift to type a sign such as "?" at all.
    const isSign = key.length === 1 && !/[a-z0-9 ]/.test(key);
    return (isSameKey &&
        event.ctrlKey === modifiers.includes("ctrl") &&
        event.metaKey === modifiers.includes("meta") &&
        event.altKey === modifiers.includes("alt") &&
        (event.shiftKey === modifiers.includes("shift") ||
            (isSign && event.shiftKey)));
};
const appleLabels = { ctrl: "⌃", meta: "⌘", alt: "⌥", shift: "⇧" };
const otherLabels = {
    ctrl: "Ctrl",
    meta: "Win",
    alt: "Alt",
    shift: "Shift",
};
const keyLabels = {
    " ": "Space",
    arrowdown: "↓",
    arrowleft: "←",
    arrowright: "→",
    arrowup: "↑",
    escape: "Esc",
};
/** What is printed on each key, such as ["⌘", "K"] or ["Ctrl", "K"]. */
export const getKeyLabels = (text, apple) => {
    const { key, modifiers } = parseShortcut(text, apple);
    const labels = apple ? appleLabels : otherLabels;
    return [
        ...modifiers.map((name) => labels[name]),
        keyLabels[key] ?? key.charAt(0).toUpperCase() + key.slice(1),
    ];
};
