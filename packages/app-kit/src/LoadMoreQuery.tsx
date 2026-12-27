import { LoadMore, type LoadMoreProps } from "@phouse/ui";
import { describeError, isForbiddenError } from "./queryErrors";

/** The parts of `useInfiniteQuery` that load the next page. */
export type InfiniteQuerySource = {
  error: unknown;
  hasNextPage: boolean;
  isFetching: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  fetchNextPage: (options?: { cancelRefetch?: boolean }) => Promise<unknown>;
};

export type UseInfiniteLoadMoreOptions = {
  loadedCount: number;
  totalCount?: number;
  /** Set it when your server says "no access" in its own way. */
  isForbidden?: boolean;
};

/** Everything a `LoadMore` needs from an infinite query. */
export const useInfiniteLoadMore = (
  query: InfiniteQuerySource,
  { loadedCount, totalCount, isForbidden }: UseInfiniteLoadMoreOptions,
): Omit<LoadMoreProps, "styles" | "style"> => {
  const { error, hasNextPage, isFetching, isFetchingNextPage } = query;
  // A failed refresh is not about the next page. `QueryState` shows that one.
  const nextPageError = query.isFetchNextPageError ? error : null;
  return {
    loadedCount,
    totalCount,
    hasMore: hasNextPage,
    loading: isFetchingNextPage,
    error:
      nextPageError === null
        ? null
        : describeError(nextPageError, "Check your connection and try again."),
    hideRetry:
      nextPageError !== null &&
      (isForbidden ?? isForbiddenError(nextPageError)),
    // A refresh replaces the pages, so the next one has to wait for it.
    disabled: isFetching && !isFetchingNextPage,
    onLoadMore: async () => {
      if (isFetching || !hasNextPage) return;
      await query.fetchNextPage({ cancelRefetch: false });
    },
  };
};

export type LoadMoreQueryProps = UseInfiniteLoadMoreOptions &
  Pick<LoadMoreProps, "styles" | "style"> & {
    /** The result of `useInfiniteQuery`. */
    query: InfiniteQuerySource;
  };

/** Goes under your rows. They stay when the next page fails. */
export const LoadMoreQuery = ({
  query,
  styles,
  style,
  ...options
}: LoadMoreQueryProps) => (
  <LoadMore
    {...useInfiniteLoadMore(query, options)}
    styles={styles}
    style={style}
  />
);
