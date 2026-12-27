"use client";
import { createContext } from "react";
/**
 * Set by the nearest box that already moves for the keyboard. Anything inside
 * it stays put, so the space is never added twice.
 */
export const KeyboardFrameContext = createContext(null);
/** For content inside a box that moves and pads itself, such as a sheet. */
export const movingKeyboardFrame = {};
