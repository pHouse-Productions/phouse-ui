export type SearchFn<Option> = (query: string, context: {
    signal: AbortSignal;
}) => Promise<readonly Option[]>;
/**
 * Runs one search at a time. A newer query cancels the older one, and a late
 * answer to an old query is dropped.
 */
export declare const useLatestSearch: <Option>(searchFn: SearchFn<Option> | undefined) => {
    options: readonly Option[];
    isLoading: boolean;
    error: string | null;
    run: (query: string) => Promise<void>;
    cancel: () => void;
};
