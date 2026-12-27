"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { LoadMore } from "../ui/index.js";
import { describeError, isForbiddenError } from "./queryErrors.js";
/** Everything a `LoadMore` needs from an infinite query. */
export const useInfiniteLoadMore = (query, { loadedCount, totalCount, isForbidden }) => {
    const { error, hasNextPage, isFetching, isFetchingNextPage } = query;
    // A failed refresh is not about the next page. `QueryState` shows that one.
    const nextPageError = query.isFetchNextPageError ? error : null;
    return {
        loadedCount,
        totalCount,
        hasMore: hasNextPage,
        loading: isFetchingNextPage,
        error: nextPageError === null
            ? null
            : describeError(nextPageError, "Check your connection and try again."),
        hideRetry: nextPageError !== null &&
            (isForbidden ?? isForbiddenError(nextPageError)),
        // A refresh replaces the pages, so the next one has to wait for it.
        disabled: isFetching && !isFetchingNextPage,
        onLoadMore: async () => {
            if (isFetching || !hasNextPage)
                return;
            await query.fetchNextPage({ cancelRefetch: false });
        },
    };
};
/** Goes under your rows. They stay when the next page fails. */
export const LoadMoreQuery = ({ query, styles, style, ...options }) => (_jsx(LoadMore, { ...useInfiniteLoadMore(query, options), styles: styles, style: style }));
