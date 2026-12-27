/**
 * How a passkey prompt ended. Closing it, or a device without passkeys, is not a
 * failure, so neither is ever shown as an error.
 */
export type PasskeyResult = {
    status: "ok";
} | {
    status: "cancelled" | "unsupported";
    message?: string;
};
/** Runs your passkey prompt. Resolving with nothing means it worked. */
export type PasskeyAction = () => PasskeyResult | void | Promise<PasskeyResult | void>;
/**
 * Reads what a browser or phone throws when someone closes the prompt or the
 * device has no passkeys. Null for a real failure.
 */
export declare const toPasskeyResult: (error: unknown) => PasskeyResult | null;
export type PasskeyNotice = {
    title: string;
    message: string;
};
/** Calm words for a prompt that ended early. */
export declare const describePasskeyResult: (result: PasskeyResult) => PasskeyNotice | null;
