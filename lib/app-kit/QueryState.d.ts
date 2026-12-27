import { type ReactNode } from "react";
/** The parts of a TanStack query that decide what to show. */
export type QueryStateSource<Data> = {
    data: Data | undefined;
    error: unknown;
    isFetching: boolean;
    isPaused?: boolean;
    /** Set by an infinite query. `LoadMoreQuery` shows that error instead. */
    isFetchNextPageError?: boolean;
    refetch: (options?: {
        cancelRefetch?: boolean;
    }) => Promise<unknown>;
};
export type QueryStateProps<Data> = {
    /** The result of `useQuery`, `useInfiniteQuery` or similar. */
    query: QueryStateSource<Data>;
    children: (data: Data) => ReactNode;
    /** Shown until the first answer. Match it to the content's shape. */
    skeleton?: ReactNode;
    isEmpty?: (data: Data) => boolean;
    /** Shown instead of the content while `isEmpty` is true. */
    empty?: ReactNode;
    /** Names what failed, such as "The jobs did not load". */
    errorTitle?: string;
    /**
     * Set it when your server says "no access" in its own way. By default a 403 and
     * a `FORBIDDEN` code count.
     */
    isForbidden?: boolean;
};
/**
 * Loading, failed, empty or loaded. What someone already sees stays on screen
 * when a refresh fails, with the error above it.
 */
export declare const QueryState: <Data>({ query, children, skeleton, isEmpty, empty, errorTitle, isForbidden, }: QueryStateProps<Data>) => import("react").JSX.Element;
