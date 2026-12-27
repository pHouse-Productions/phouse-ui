"use client";
export const digitsOf = (text) => text.replace(/\D/g, "");
/**
 * The code after an edit. A whole code that lands in a half-filled field, pasted
 * or filled in by the phone, starts over from the first box.
 */
export const readCode = (text, previous, length) => {
    const digits = digitsOf(text);
    const added = text.startsWith(previous)
        ? digitsOf(text.slice(previous.length))
        : "";
    return (added.length >= length ? added : digits).slice(0, length);
};
/** Nothing changes before the first digit. */
export const removeDigit = (code, index) => index < 0 ? code : code.slice(0, index) + code.slice(index + 1);
