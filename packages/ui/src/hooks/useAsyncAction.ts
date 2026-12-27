import { useRef, useState } from "react";
import { describeError } from "./useLatestState";

export type AsyncActionResult<T> = { ok: true; value: T } | { ok: false };

/**
 * Runs one action at a time. A second press is ignored even when it lands before
 * the buttons turn off.
 */
export const useAsyncAction = () => {
  const running = useRef(false);
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return {
    isPending,
    error,
    clearError: () => setError(null),
    run: async <T>(
      action: () => T | Promise<T>,
      fallbackError: string,
    ): Promise<AsyncActionResult<T>> => {
      if (running.current) return { ok: false };
      running.current = true;
      setPending(true);
      setError(null);
      try {
        return { ok: true, value: await action() };
      } catch (reason) {
        setError(describeError(reason, fallbackError));
        return { ok: false };
      } finally {
        running.current = false;
        setPending(false);
      }
    },
  };
};
