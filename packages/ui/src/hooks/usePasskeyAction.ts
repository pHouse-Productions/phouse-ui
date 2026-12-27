import { useState } from "react";
import {
  describePasskeyResult,
  toPasskeyResult,
  type PasskeyAction,
  type PasskeyNotice,
  type PasskeyResult,
} from "../components/passkeyModel";
import type { useAsyncAction } from "./useAsyncAction";

/** Runs a passkey prompt, and keeps "canceled" apart from "failed". */
export const usePasskeyAction = (
  { run }: Pick<ReturnType<typeof useAsyncAction>, "run">,
  fallbackError: string,
) => {
  const [notice, setNotice] = useState<PasskeyNotice | null>(null);
  return {
    notice,
    clearNotice: () => setNotice(null),
    /** Resolves to true when the passkey was used or added. */
    prompt: async (action: PasskeyAction): Promise<boolean> => {
      const result = await run(async (): Promise<PasskeyResult> => {
        setNotice(null);
        try {
          return (await action()) ?? { status: "ok" };
        } catch (error) {
          const known = toPasskeyResult(error);
          if (known) return known;
          throw error;
        }
      }, fallbackError);
      if (!result.ok) return false;
      setNotice(describePasskeyResult(result.value));
      return result.value.status === "ok";
    },
  };
};
