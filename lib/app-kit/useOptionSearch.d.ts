import type { SelectOption } from "../ui/index.js";
import { type Query, type QueryKey } from "@tanstack/react-query";
export type AsyncOptionRequest = {
    /** Trimmed. Empty when the list has just opened. */
    search: string;
    /** Pass it to `fetch`, so an outdated request stops. */
    signal: AbortSignal;
};
export type OptionSearchOptions = {
    /** Names the records, such as `["sites", tenantId]`. The hook adds the search. */
    queryKey: QueryKey;
    queryFn: (request: AsyncOptionRequest) => Promise<readonly SelectOption[]>;
    /** Wait after the last key before a request. Defaults to 250. */
    searchDebounceMs?: number;
    /** Set false until the request has what it needs. */
    enabled?: boolean;
    /** How long an answer stays fresh. Defaults to your `QueryClient`'s setting. */
    staleTime?: number;
};
/**
 * The last answer stays until the next arrives, unless the list itself changed.
 * The last part of a query's key is what it asked for.
 */
export declare const keepWithinList: (list: string) => <Data>(previous: Data | undefined, previousQuery: Pick<Query, "queryKey"> | undefined) => Data | undefined;
/** The query behind a list of options that opens and searches. */
export declare const useOptionSearch: ({ queryKey, queryFn, searchDebounceMs, enabled, staleTime, }: OptionSearchOptions) => {
    query: import("@tanstack/react-query").UseQueryResult<readonly SelectOption[], Error>;
    search: string;
    /** Changes when the list itself does, such as for another tenant. */
    list: string;
    options: readonly SelectOption[];
    setOpen: import("react").Dispatch<import("react").SetStateAction<boolean>>;
    /** What a list with a search field needs to show the query. */
    listProps: {
        onSearchChange: (text: string) => void;
        searchDebounceMs: number;
        loading: boolean;
        error: string | null;
        onRetry: () => undefined;
    };
};
