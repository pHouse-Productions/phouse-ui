"use client";
import { useState } from "react";
import { describePasskeyResult, toPasskeyResult, } from "../components/passkeyModel.js";
/** Runs a passkey prompt, and keeps "canceled" apart from "failed". */
export const usePasskeyAction = ({ run }, fallbackError) => {
    const [notice, setNotice] = useState(null);
    return {
        notice,
        clearNotice: () => setNotice(null),
        /** Resolves to true when the passkey was used or added. */
        prompt: async (action) => {
            const result = await run(async () => {
                setNotice(null);
                try {
                    return (await action()) ?? { status: "ok" };
                }
                catch (error) {
                    const known = toPasskeyResult(error);
                    if (known)
                        return known;
                    throw error;
                }
            }, fallbackError);
            if (!result.ok)
                return false;
            setNotice(describePasskeyResult(result.value));
            return result.value.status === "ok";
        },
    };
};
