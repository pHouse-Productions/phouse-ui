import { createContext } from "react";

type KeyboardFrame = {
  /**
   * Hands the bottom safe area to a footer until the returned function runs.
   * Missing when an overlay already takes care of it.
   */
  addFooter?: () => () => void;
};

/**
 * Set by the nearest box that already moves for the keyboard. Anything inside
 * it stays put, so the space is never added twice.
 */
export const KeyboardFrameContext = createContext<KeyboardFrame | null>(null);

/** For content inside a box that moves and pads itself, such as a sheet. */
export const movingKeyboardFrame: KeyboardFrame = {};
