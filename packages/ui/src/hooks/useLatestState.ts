import { useRef, useState } from "react";

/**
 * State that async work can read back at once. `getLatest` returns the newest
 * value, even before the next render.
 */
export const useLatestState = <T>(initial: T) => {
  const [value, setValue] = useState(initial);
  const latest = useRef(value);
  return {
    value,
    getLatest: () => latest.current,
    update: (change: (current: T) => T) => {
      latest.current = change(latest.current);
      setValue(latest.current);
    },
  };
};

/** A thrown error's own words, or the fallback when it has none. */
export const describeError = (error: unknown, fallback: string): string =>
  error instanceof Error && error.message.trim() !== ""
    ? error.message
    : fallback;
