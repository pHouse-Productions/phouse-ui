export type AsyncActionResult<T> = {
    ok: true;
    value: T;
} | {
    ok: false;
};
/**
 * Runs one action at a time. A second press is ignored even when it lands before
 * the buttons turn off.
 */
export declare const useAsyncAction: () => {
    isPending: boolean;
    error: string | null;
    clearError: () => void;
    run: <T>(action: () => T | Promise<T>, fallbackError: string) => Promise<AsyncActionResult<T>>;
};
