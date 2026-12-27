/**
 * State that async work can read back at once. `getLatest` returns the newest
 * value, even before the next render.
 */
export declare const useLatestState: <T>(initial: T) => {
    value: T;
    getLatest: () => T;
    update: (change: (current: T) => T) => void;
};
/** A thrown error's own words, or the fallback when it has none. */
export declare const describeError: (error: unknown, fallback: string) => string;
