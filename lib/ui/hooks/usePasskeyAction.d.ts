import { type PasskeyAction, type PasskeyNotice } from "../components/passkeyModel.js";
import type { useAsyncAction } from "./useAsyncAction.js";
/** Runs a passkey prompt, and keeps "canceled" apart from "failed". */
export declare const usePasskeyAction: ({ run }: Pick<ReturnType<typeof useAsyncAction>, "run">, fallbackError: string) => {
    notice: PasskeyNotice | null;
    clearNotice: () => void;
    /** Resolves to true when the passkey was used or added. */
    prompt: (action: PasskeyAction) => Promise<boolean>;
};
