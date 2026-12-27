import { type LoadMoreProps } from "../ui/index.js";
/** The parts of `useInfiniteQuery` that load the next page. */
export type InfiniteQuerySource = {
    error: unknown;
    hasNextPage: boolean;
    isFetching: boolean;
    isFetchingNextPage: boolean;
    isFetchNextPageError: boolean;
    fetchNextPage: (options?: {
        cancelRefetch?: boolean;
    }) => Promise<unknown>;
};
export type UseInfiniteLoadMoreOptions = {
    loadedCount: number;
    totalCount?: number;
    /** Set it when your server says "no access" in its own way. */
    isForbidden?: boolean;
};
/** Everything a `LoadMore` needs from an infinite query. */
export declare const useInfiniteLoadMore: (query: InfiniteQuerySource, { loadedCount, totalCount, isForbidden }: UseInfiniteLoadMoreOptions) => Omit<LoadMoreProps, "styles" | "style">;
export type LoadMoreQueryProps = UseInfiniteLoadMoreOptions & Pick<LoadMoreProps, "styles" | "style"> & {
    /** The result of `useInfiniteQuery`. */
    query: InfiniteQuerySource;
};
/** Goes under your rows. They stay when the next page fails. */
export declare const LoadMoreQuery: ({ query, styles, style, ...options }: LoadMoreQueryProps) => import("react").JSX.Element;
